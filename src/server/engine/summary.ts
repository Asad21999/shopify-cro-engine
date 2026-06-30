import { AuditReport, Recommendation, SummaryBlock } from "@/types/cro";

function asBullet(rec: Recommendation): string {
  return `${rec.title}: ${rec.evidence}`;
}

export function buildSummary(input: {
  recommendations: Recommendation[];
  report: Omit<AuditReport, "summary" | "experiments" | "comparison">;
}): SummaryBlock {
  const sorted = [...input.recommendations].sort((a, b) => b.priorityScore - a.priorityScore);
  const top = sorted.slice(0, 5);
  const quickWins = sorted.filter((r) => r.implementationEffort === "Low").slice(0, 4);
  const longTerm = sorted.filter((r) => r.implementationEffort !== "Low").slice(0, 4);

  const strengths: string[] = [];
  if (input.report.crawl.navigation.policyLinks.length > 0) {
    strengths.push(
      `Footer includes ${input.report.crawl.navigation.policyLinks.length} policy-oriented links, indicating baseline trust/legal discoverability.`,
    );
  }
  if (input.report.crawl.products.length > 0) {
    strengths.push(
      `Product JSON endpoints were discovered for ${input.report.crawl.products.length} items, enabling rich merchandising instrumentation.`,
    );
  }

  const weaknesses = top.map(asBullet);

  return {
    executiveSummary:
      top.length > 0
        ? `The audit identified ${sorted.length} evidence-based CRO opportunities. Highest-priority opportunities center around ${top
            .slice(0, 3)
            .map((r) => r.category.toLowerCase())
            .join(", ")} improvements with strong impact-confidence alignment.`
        : "The audit surfaced limited opportunities from available crawl evidence. Consider expanding crawl depth.",
    topOpportunities: top.map(asBullet),
    quickWins: quickWins.map(asBullet),
    longTermImprovements: longTerm.map(asBullet),
    revenueOpportunities: sorted
      .filter((r) => r.expectedImpact === "High")
      .slice(0, 4)
      .map((r) => `${r.title} (priority ${r.priorityScore}) supported by: ${r.evidence}`),
    conversionFrictionSummary: sorted.slice(0, 5).map((r) => r.explanation),
    strengths,
    weaknesses,
  };
}
