import { CrawlSnapshot, Recommendation } from "@/types/cro";
import { getCollections, makeRecommendation } from "./helpers";

export function analyzeCollections(snapshot: CrawlSnapshot): Recommendation[] {
  const collections = getCollections(snapshot);
  if (!collections.length) return [];

  const recommendations: Recommendation[] = [];
  const lowDensity = collections.filter((c) => c.imageCount < 6);
  if (lowDensity.length > 0) {
    recommendations.push(
      makeRecommendation({
        id: "collections-density",
        title: "Increase product density on collection pages",
        category: "Collections",
        evidence: `${lowDensity.length} collection pages show fewer than 6 images/cards, including ${lowDensity[0].url}.`,
        explanation:
          "Low SKU visibility per page can slow product discovery and reduce click-through rate to PDPs.",
        expectedImpact: "Medium",
        confidence: 78,
        implementationEffort: "Medium",
        businessValue: 75,
        trafficInfluence: 83,
      }),
    );
  }

  const weakCtas = collections.filter((c) => !c.ctas.some((cta) => /quick add|add to cart|view/i.test(cta)));
  if (weakCtas.length > 0) {
    recommendations.push(
      makeRecommendation({
        id: "collections-quickadd",
        title: "Introduce quick-add or stronger collection CTAs",
        category: "Collections",
        evidence: `${weakCtas.length} collection pages lack quick-add or product-forward CTA patterns in detected controls.`,
        explanation:
          "Without fast action points, shoppers must navigate deeper before intent capture, increasing drop-off.",
        expectedImpact: "High",
        confidence: 81,
        implementationEffort: "Medium",
        businessValue: 86,
        trafficInfluence: 80,
      }),
    );
  }

  const noMeta = collections.filter((c) => !c.description);
  if (noMeta.length > 0) {
    recommendations.push(
      makeRecommendation({
        id: "collections-meta",
        title: "Fill missing collection meta descriptions",
        category: "Technical",
        evidence: `${noMeta.length} collection URLs are missing meta descriptions, including ${noMeta[0].url}.`,
        explanation:
          "Thin snippets in search and social previews can reduce qualified organic entry into high-intent category pages.",
        expectedImpact: "Low",
        confidence: 80,
        implementationEffort: "Low",
        businessValue: 58,
        trafficInfluence: 61,
      }),
    );
  }

  return recommendations;
}
