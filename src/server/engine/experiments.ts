import { ExperimentBrief, Recommendation } from "@/types/cro";

export function generateExperiments(recommendations: Recommendation[]): ExperimentBrief[] {
  return [...recommendations]
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 10)
    .map((rec) => ({
      recommendationId: rec.id,
      hypothesis: `${rec.title} will improve conversion behavior because current evidence shows: ${rec.evidence}`,
      whyItMatters: rec.explanation,
      implementationSteps: [
        `Design variant focused on: ${rec.title}`,
        "Implement A/B test using feature flag or split testing tool",
        "Run until statistical confidence threshold is reached",
        "Roll out winning variant with tracking guardrails",
      ],
      primaryKpi: "Conversion Rate",
      secondaryKpi: rec.category === "Cart" ? "Checkout Start Rate" : "Add to Cart Rate",
      expectedLift:
        rec.expectedImpact === "High"
          ? "3-8%"
          : rec.expectedImpact === "Medium"
            ? "1-4%"
            : "0.5-2%",
    }));
}
