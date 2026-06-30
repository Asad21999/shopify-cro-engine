import { z } from "zod";
import { ComparisonReport, CrawlSnapshot, ExperimentBrief, Recommendation, SummaryBlock } from "@/types/cro";

type LlmProvider = "gemini" | "openai";

function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
}

const llmOutputSchema = z.object({
  recommendations: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string(),
        category: z.string(),
        evidence: z.string(),
        explanation: z.string(),
        expectedImpact: z.string(),
        confidence: z.union([z.number(), z.string()]),
        implementationEffort: z.string(),
        businessValue: z.union([z.number(), z.string()]),
        trafficInfluence: z.union([z.number(), z.string()]),
        priorityScore: z.union([z.number(), z.string()]),
      }),
    )
    .min(6)
    .max(30),
  scoring: z.object({
    overallCroScore: z.union([z.number(), z.string()]),
    revenueOpportunityEstimate: z.string(),
  }),
  charts: z.object({
    recommendationDistribution: z.union([
      z.array(
        z.object({
          name: z.string(),
          value: z.union([z.number(), z.string()]),
        }),
      ),
      z.record(z.string(), z.union([z.number(), z.string()])),
    ]),
  }),
  summary: z.object({
    executiveSummary: z.string(),
    topOpportunities: z.union([z.array(z.string()), z.string()]),
    quickWins: z.union([z.array(z.string()), z.string()]),
    longTermImprovements: z.union([z.array(z.string()), z.string()]),
    revenueOpportunities: z.union([z.array(z.string()), z.string()]),
    conversionFrictionSummary: z.union([z.array(z.string()), z.string()]),
    strengths: z.union([z.array(z.string()), z.string()]),
    weaknesses: z.union([z.array(z.string()), z.string()]),
  }),
  experiments: z
    .array(
      z.object({
        recommendationId: z.string(),
        hypothesis: z.string(),
        whyItMatters: z.string(),
        implementationSteps: z.union([z.array(z.string()), z.string()]),
        primaryKpi: z.string(),
        secondaryKpi: z.string(),
        expectedLift: z.string(),
      }),
    )
    .min(1)
    .max(10),
});

interface LlmEnhancementInput {
  crawl: CrawlSnapshot;
  recommendations: Recommendation[];
  deterministicSummary: SummaryBlock;
  deterministicExperiments: ExperimentBrief[];
  comparison?: ComparisonReport;
}

interface LlmEnhancementOutput {
  called: boolean;
  success: boolean;
  provider: LlmProvider;
  recommendations: Recommendation[];
  scoring: {
    overallCroScore: number;
    revenueOpportunityEstimate: string;
  };
  charts: {
    recommendationDistribution: Array<{ name: string; value: number }>;
  };
  summary: SummaryBlock;
  experiments: ExperimentBrief[];
  model: string;
  reason?: string;
}

export function isLlmConfigured(): boolean {
  return getConfiguredProvider() !== null;
}

export function getConfiguredProvider(): LlmProvider | null {
  const requested = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (requested === "gemini" || requested === "gemeni") {
    return getGeminiApiKey() ? "gemini" : null;
  }
  if (requested === "openai") {
    return process.env.OPENAI_API_KEY ? "openai" : null;
  }

  // Default behavior is Gemini-first and no implicit OpenAI fallback.
  if (getGeminiApiKey()) return "gemini";
  return null;
}

export async function enhanceWithLlm(input: LlmEnhancementInput): Promise<LlmEnhancementOutput | null> {
  const provider = getConfiguredProvider();
  if (!provider) return null;

  const model =
    provider === "gemini"
      ? process.env.GEMINI_MODEL ?? "gemini-2.0-flash"
      : process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const openAiBaseUrl = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");

  const compactPayload = {
    storeUrl: input.crawl.storeUrl,
    crawledAt: input.crawl.crawledAt,
    recommendationCount: input.recommendations.length,
    recommendations: input.recommendations.slice(0, 12).map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      evidence: r.evidence,
      explanation: r.explanation,
      expectedImpact: r.expectedImpact,
      confidence: r.confidence,
      effort: r.implementationEffort,
      priorityScore: r.priorityScore,
    })),
    crawlSignals: {
      pageCount: input.crawl.pages.length,
      productCount: input.crawl.products.length,
      navItems: input.crawl.navigation.primaryMenuItems.length,
      policyLinks: input.crawl.navigation.policyLinks.length,
      crawlErrors: input.crawl.errors.slice(0, 20),
    },
    comparison: input.comparison,
    deterministicSummary: input.deterministicSummary,
    deterministicExperiments: input.deterministicExperiments,
  };

  const prompt = [
    "You are a senior Shopify CRO strategist.",
    "Generate FULL CRO recommendations, summary, and experiments ONLY from provided evidence. Never invent facts.",
    "Cover all major CRO areas: Homepage, Collections, Products, Cart, Merchandising, Trust, Technical.",
    "Each recommendation must include direct evidence and clear explanation.",
    "Scores must be decided by the LLM based on evidence quality and business impact.",
    "Set recommendation priorityScore from 0-100.",
    "Set global scoring.overallCroScore from 0-100 and revenueOpportunityEstimate as a concise range string.",
    "Provide charts.recommendationDistribution using category counts for recommendations.",
    "Use concise executive language and maintain strict JSON output.",
    "Keep language concise and executive-friendly.",
    "Return strict JSON with this exact shape:",
    '{"recommendations":[{"id":"","title":"","category":"Homepage","evidence":"","explanation":"","expectedImpact":"High","confidence":0,"implementationEffort":"Low","businessValue":0,"trafficInfluence":0,"priorityScore":0}],"scoring":{"overallCroScore":0,"revenueOpportunityEstimate":""},"charts":{"recommendationDistribution":[{"name":"Homepage","value":1}]},"summary":{"executiveSummary":"","topOpportunities":[],"quickWins":[],"longTermImprovements":[],"revenueOpportunities":[],"conversionFrictionSummary":[],"strengths":[],"weaknesses":[]},"experiments":[{"recommendationId":"","hypothesis":"","whyItMatters":"","implementationSteps":[],"primaryKpi":"","secondaryKpi":"","expectedLift":""}]}',
  ].join("\n");

  try {
    const llmResponse =
      provider === "gemini"
        ? await callGemini({
            model,
            prompt,
            compactPayload,
          })
        : await callOpenAi({
            model,
            prompt,
            compactPayload,
            baseUrl: openAiBaseUrl,
          });

    if (!llmResponse.ok) {
      return {
        called: true,
        success: false,
        provider,
        recommendations: input.recommendations,
        scoring: {
          overallCroScore: 0,
          revenueOpportunityEstimate: "",
        },
        charts: {
          recommendationDistribution: [],
        },
        summary: input.deterministicSummary,
        experiments: input.deterministicExperiments,
        model,
        reason: llmResponse.error,
      };
    }

    const content = llmResponse.content;
    if (!content) {
      return {
        called: true,
        success: false,
        provider,
        recommendations: input.recommendations,
        scoring: {
          overallCroScore: 0,
          revenueOpportunityEstimate: "",
        },
        charts: {
          recommendationDistribution: [],
        },
        summary: input.deterministicSummary,
        experiments: input.deterministicExperiments,
        model,
        reason: `${provider} response had no message content.`,
      };
    }

    let parsed = safeParseJsonObject(content);
    if (!parsed && provider === "gemini") {
      const repairPrompt = [
        "Your previous output was not valid JSON.",
        "Return ONLY valid JSON with no markdown fences and no commentary.",
        "Preserve the same meaning and fields as before.",
        "Required top-level keys: recommendations, scoring, charts, summary, experiments.",
      ].join("\n");

      const repairResponse = await callGemini({
        model,
        prompt: repairPrompt,
        compactPayload: {
          invalidOutput: content.slice(0, 16000),
        },
      });

      if (repairResponse.ok) {
        parsed = safeParseJsonObject(repairResponse.content);
      }
    }

    if (!parsed) {
      return {
        called: true,
        success: false,
        provider,
        recommendations: input.recommendations,
        scoring: {
          overallCroScore: 0,
          revenueOpportunityEstimate: "",
        },
        charts: {
          recommendationDistribution: [],
        },
        summary: input.deterministicSummary,
        experiments: input.deterministicExperiments,
        model,
        reason: `${provider} response content was not valid JSON.`,
      };
    }

    const validated = llmOutputSchema.safeParse(parsed);
    if (!validated.success) {
      return {
        called: true,
        success: false,
        provider,
        recommendations: input.recommendations,
        scoring: {
          overallCroScore: 0,
          revenueOpportunityEstimate: "",
        },
        charts: {
          recommendationDistribution: [],
        },
        summary: input.deterministicSummary,
        experiments: input.deterministicExperiments,
        model,
        reason: `${provider} JSON did not match expected schema: ${validated.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join(" | ")}`,
      };
    }

    const llmRecommendations: Recommendation[] = validated.data.recommendations.map((rec, index) => {
      const id = rec.id?.trim() || `llm-${slugify(rec.title)}-${index + 1}`;
      const confidence = clamp0to100(toNumber(rec.confidence, 70));
      const businessValue = clamp0to100(toNumber(rec.businessValue, 70));
      const trafficInfluence = clamp0to100(toNumber(rec.trafficInfluence, 70));
      const llmPriority = clamp0to100(toNumber(rec.priorityScore, 70));

      return {
        id,
        title: rec.title,
        category: toCategory(rec.category),
        evidence: rec.evidence,
        explanation: rec.explanation,
        expectedImpact: toImpact(rec.expectedImpact),
        confidence,
        implementationEffort: toEffort(rec.implementationEffort),
        businessValue,
        trafficInfluence,
        priorityScore: llmPriority,
      };
    });

    const recommendationIds = new Set(llmRecommendations.map((r) => r.id));
    const experiments = validated.data.experiments
      .filter((exp) => recommendationIds.has(exp.recommendationId))
      .map((exp) => ({
        ...exp,
        implementationSteps: toStringArray(exp.implementationSteps).slice(0, 6),
      }))
      .slice(0, 10);

    return {
      called: true,
      success: true,
      provider,
      recommendations: llmRecommendations,
      scoring: {
        overallCroScore: clamp0to100(toNumber(validated.data.scoring.overallCroScore, 70)),
        revenueOpportunityEstimate: validated.data.scoring.revenueOpportunityEstimate,
      },
      charts: {
        recommendationDistribution: normalizeDistribution(validated.data.charts.recommendationDistribution),
      },
      summary: {
        executiveSummary: validated.data.summary.executiveSummary,
        topOpportunities: toStringArray(validated.data.summary.topOpportunities),
        quickWins: toStringArray(validated.data.summary.quickWins),
        longTermImprovements: toStringArray(validated.data.summary.longTermImprovements),
        revenueOpportunities: toStringArray(validated.data.summary.revenueOpportunities),
        conversionFrictionSummary: toStringArray(validated.data.summary.conversionFrictionSummary),
        strengths: toStringArray(validated.data.summary.strengths),
        weaknesses: toStringArray(validated.data.summary.weaknesses),
      },
      experiments,
      model,
    };
  } catch {
    return {
      called: true,
      success: false,
      provider,
      recommendations: input.recommendations,
      scoring: {
        overallCroScore: 0,
        revenueOpportunityEstimate: "",
      },
      charts: {
        recommendationDistribution: [],
      },
      summary: input.deterministicSummary,
      experiments: input.deterministicExperiments,
      model,
      reason: `${provider} request threw a network/runtime error.`,
    };
  }
}

async function callOpenAi(input: {
  model: string;
  prompt: string;
  compactPayload: unknown;
  baseUrl: string;
}): Promise<{ ok: true; content: string } | { ok: false; error: string }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "OpenAI provider selected but OPENAI_API_KEY is missing." };
  }

  const response = await fetch(`${input.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: input.model,
      temperature: 0.2,
      messages: [
        { role: "system", content: input.prompt },
        {
          role: "user",
          content: `Audit dataset:\n${JSON.stringify(input.compactPayload)}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    return {
      ok: false,
      error: `OpenAI request failed (${response.status}): ${body.slice(0, 220) || "no response body"}`,
    };
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    return { ok: false, error: "OpenAI response had no message content." };
  }
  return { ok: true, content };
}

async function callGemini(input: {
  model: string;
  prompt: string;
  compactPayload: unknown;
}): Promise<{ ok: true; content: string } | { ok: false; error: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return { ok: false, error: "Gemini provider selected but GEMINI_API_KEY/GOOGLE_API_KEY is missing." };
  }

  const baseUrl = (process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta").replace(
    /\/$/,
    "",
  );
  const fallbackModels = (process.env.GEMINI_MODEL_FALLBACKS ?? "gemini-1.5-flash,gemini-1.5-flash-8b")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  const candidateModels = [input.model, ...fallbackModels.filter((m) => m !== input.model)];

  let lastError = "Gemini request failed for unknown reason.";

  for (const model of candidateModels) {
    const maxOutputTokens = Number(process.env.GEMINI_MAX_OUTPUT_TOKENS ?? 4096);
    const endpoint = `${baseUrl}/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: input.prompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: `Audit dataset:\n${JSON.stringify(input.compactPayload)}` }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          maxOutputTokens,
        },
      }),
    });

    if (response.ok) {
      const json = (await response.json()) as {
        candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
      };
      console.log("[LLM][Gemini] success response", {
        model,
        hasCandidates: Boolean(json.candidates?.length),
        candidateCount: json.candidates?.length ?? 0,
        finishReason: json.candidates?.[0]?.finishReason,
      });

      const content = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("\n").trim();
      if (!content) {
        lastError = `Gemini model ${model} returned no candidate content.`;
        console.log("[LLM][Gemini] empty content", { model });
        continue;
      }

      console.log("[LLM][Gemini] content preview", {
        model,
        contentLength: content.length,
        preview: content.slice(0, 800),
      });

      return { ok: true, content };
    }

    const body = await response.text().catch(() => "");
    const bodySnippet = body.slice(0, 300) || "no response body";
    console.log("[LLM][Gemini] error response", {
      model,
      status: response.status,
      bodySnippet,
    });
    if (response.status === 429) {
      lastError =
        `Gemini request failed (429) on model ${model}. This usually means rate-limit or quota exhaustion for this project. ` +
        `Check Google AI Studio project billing/quota, then retry. Raw: ${bodySnippet}`;
      continue;
    }

    lastError = `Gemini request failed (${response.status}) on model ${model}: ${bodySnippet}`;
    if (response.status >= 400 && response.status < 500) {
      break;
    }
  }

  return {
    ok: false,
    error: lastError,
  };
}

function safeParseJsonObject(content: string): unknown | null {
  const cleaned = content
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .replace(/\u0000/g, "")
    .trim();

  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) return null;

  const candidate = cleaned.slice(first, last + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function clamp0to100(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function toNumber(value: number | string, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const clean = value.replace(/[^0-9.-]/g, "");
    const parsed = Number(clean);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toImpact(value: string): "Low" | "Medium" | "High" {
  const v = value.trim().toLowerCase();
  if (v.includes("high")) return "High";
  if (v.includes("low")) return "Low";
  return "Medium";
}

function toEffort(value: string): "Low" | "Medium" | "High" {
  const v = value.trim().toLowerCase();
  if (v.includes("high")) return "High";
  if (v.includes("low")) return "Low";
  return "Medium";
}

function toCategory(value: string): Recommendation["category"] {
  const v = value.trim().toLowerCase();
  if (v.includes("home")) return "Homepage";
  if (v.includes("collection")) return "Collections";
  if (v.includes("product") || v.includes("pdp")) return "Products";
  if (v.includes("cart") || v.includes("checkout")) return "Cart";
  if (v.includes("merch")) return "Merchandising";
  if (v.includes("trust")) return "Trust";
  if (v.includes("tech") || v.includes("schema") || v.includes("meta")) return "Technical";
  return "Overview";
}

function toStringArray(value: string[] | string): string[] {
  if (Array.isArray(value)) return value.filter(Boolean);
  return value
    .split(/\n|\||;|\u2022|\-/g)
    .map((v) => v.trim())
    .filter(Boolean);
}

function normalizeDistribution(
  value: Array<{ name: string; value: number | string }> | Record<string, number | string>,
): Array<{ name: string; value: number }> {
  if (Array.isArray(value)) {
    return value
      .map((row) => ({
        name: row.name,
        value: Math.max(0, Math.round(toNumber(row.value, 0))),
      }))
      .filter((row) => row.name && row.value > 0);
  }

  return Object.entries(value)
    .map(([name, count]) => ({
      name,
      value: Math.max(0, Math.round(toNumber(count, 0))),
    }))
    .filter((row) => row.name && row.value > 0);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
