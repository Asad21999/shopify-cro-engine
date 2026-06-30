import { AuditReport, Recommendation } from "@/types/cro";
import { analyzeCart } from "@/server/analyzers/cart";
import { analyzeCollections } from "@/server/analyzers/collections";
import { analyzeHomepage } from "@/server/analyzers/homepage";
import { analyzeMerchandising } from "@/server/analyzers/merchandising";
import { analyzeProducts } from "@/server/analyzers/products";
import { buildComparisonReport } from "@/server/comparison/gap";
import { crawlStore } from "@/server/crawler";
import { generateExperiments } from "./experiments";
import { enhanceWithLlm, getConfiguredProvider, isLlmConfigured } from "./llm";
import { buildSummary } from "./summary";

export interface RunAuditInput {
  storeUrl: string;
  competitorUrl?: string;
}

export async function runAudit(input: RunAuditInput): Promise<AuditReport> {
  const strictLlm = (process.env.LLM_STRICT ?? "true").toLowerCase() !== "false";
  if (strictLlm && !isLlmConfigured()) {
    throw new Error(
      "LLM strict mode is enabled, but no provider credentials are configured. Set GEMINI_API_KEY/GOOGLE_API_KEY or OPENAI_API_KEY.",
    );
  }

  const crawl = await crawlStore(input.storeUrl);

  if (!crawl.isShopifyLikely) {
    throw new Error(
      "This website does not appear to be a Shopify storefront from available evidence (theme markers and product JSON endpoints).",
    );
  }

  const deterministicRecommendations: Recommendation[] = [
    ...analyzeHomepage(crawl),
    ...analyzeCollections(crawl),
    ...analyzeProducts(crawl),
    ...analyzeCart(crawl),
    ...analyzeMerchandising(crawl),
  ]
    .filter((r, idx, arr) => arr.findIndex((x) => x.id === r.id) === idx)
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const baseReport = {
    requestUrl: input.storeUrl,
    competitorUrl: input.competitorUrl,
    generatedAt: new Date().toISOString(),
    ai: {
      llmEnhanced: false,
      llmCalled: false,
      llmConfigured: isLlmConfigured(),
      provider: getConfiguredProvider() ?? undefined,
      model: undefined as string | undefined,
      reason: undefined as string | undefined,
    },
    crawl,
    charts: {
      recommendationDistribution: Object.entries(
        deterministicRecommendations.reduce<Record<string, number>>((acc, rec) => {
          acc[rec.category] = (acc[rec.category] ?? 0) + 1;
          return acc;
        }, {}),
      ).map(([name, value]) => ({ name, value })),
      source: "computed" as const,
    },
    recommendations: deterministicRecommendations,
    overallCroScore: computeOverallCroScore(deterministicRecommendations),
    revenueOpportunityEstimate: computeRevenueOpportunity(deterministicRecommendations),
  };

  const deterministicSummary = buildSummary({
    recommendations: deterministicRecommendations,
    report: baseReport,
  });

  const deterministicExperiments = generateExperiments(deterministicRecommendations);

  let comparison: AuditReport["comparison"];
  if (input.competitorUrl) {
    const competitorCrawl = await crawlStore(input.competitorUrl);
    comparison = buildComparisonReport(crawl, competitorCrawl);
  }

  const llmResult = await enhanceWithLlm({
    crawl,
    recommendations: deterministicRecommendations,
    deterministicSummary,
    deterministicExperiments,
    comparison,
  });

  if (strictLlm && (!llmResult || !llmResult.success)) {
    throw new Error(
      `LLM strict mode requires model-calculated output, but LLM failed: ${llmResult?.reason ?? "no response"}`,
    );
  }

  const recommendations = [...(llmResult?.recommendations ?? deterministicRecommendations)].sort(
    (a, b) => b.priorityScore - a.priorityScore,
  );

  const computedDistribution = Object.entries(
    recommendations.reduce<Record<string, number>>((acc, rec) => {
      acc[rec.category] = (acc[rec.category] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const llmDistribution = llmResult?.charts.recommendationDistribution ?? [];

  const summary = llmResult?.summary ?? deterministicSummary;

  const experiments = llmResult?.experiments.length
    ? llmResult.experiments
    : deterministicExperiments;

  return {
    ...baseReport,
    ai: {
      llmEnhanced: Boolean(llmResult?.success),
      llmCalled: Boolean(llmResult?.called),
      llmConfigured: isLlmConfigured(),
      provider: llmResult?.provider ?? getConfiguredProvider() ?? undefined,
      model: llmResult?.model,
      reason:
        llmResult?.reason ??
        (isLlmConfigured()
          ? undefined
          : "No LLM credentials found. Set GOOGLE_API_KEY (Gemini) or OPENAI_API_KEY (OpenAI)."),
    },
    summary,
    experiments,
    comparison,
    charts: {
      recommendationDistribution: llmDistribution.length
        ? llmDistribution
        : strictLlm
          ? []
          : computedDistribution,
      source: llmDistribution.length ? "llm" : "computed",
    },
    recommendations,
    overallCroScore: llmResult?.scoring.overallCroScore ?? computeOverallCroScore(recommendations),
    revenueOpportunityEstimate:
      llmResult?.scoring.revenueOpportunityEstimate ?? computeRevenueOpportunity(recommendations),
  };
}

function computeOverallCroScore(recommendations: Recommendation[]): number {
  if (!recommendations.length) return 72;
  const avgPriority = recommendations.reduce((sum, r) => sum + r.priorityScore, 0) / recommendations.length;
  return Math.max(30, Math.min(96, Math.round(100 - avgPriority * 0.55)));
}

function computeRevenueOpportunity(recommendations: Recommendation[]): string {
  const high = recommendations.filter((r) => r.expectedImpact === "High").length;
  const medium = recommendations.filter((r) => r.expectedImpact === "Medium").length;
  const liftLow = high * 2 + medium * 0.8;
  const liftHigh = high * 6 + medium * 2.2;
  return `${liftLow.toFixed(1)}% - ${liftHigh.toFixed(1)}% potential conversion lift (modeled).`;
}
