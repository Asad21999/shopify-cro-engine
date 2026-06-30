import { CrawlSnapshot, Recommendation } from "@/types/cro";
import { makeRecommendation } from "./helpers";

export function analyzeMerchandising(snapshot: CrawlSnapshot): Recommendation[] {
  const recommendations: Recommendation[] = [];

  const compareAtCoverage = snapshot.products.filter(
    (p) => p.compareAtPriceMin !== null && p.priceMin !== null && p.compareAtPriceMin > p.priceMin,
  );

  if (snapshot.products.length > 0 && compareAtCoverage.length === 0) {
    recommendations.push(
      makeRecommendation({
        id: "merchandising-discount-visibility",
        title: "Audit discount merchandising consistency",
        category: "Merchandising",
        evidence: `0/${snapshot.products.length} sampled products expose compare-at pricing in Shopify JSON endpoints.`,
        explanation:
          "Without clear savings cues, price anchoring opportunities are limited on both collections and PDPs.",
        expectedImpact: "Medium",
        confidence: 72,
        implementationEffort: "Medium",
        businessValue: 70,
        trafficInfluence: 74,
      }),
    );
  }

  const outOfStockHeavy = snapshot.products.filter((p) => p.variantCount > 0 && p.inStockVariantCount === 0);
  if (outOfStockHeavy.length > 0) {
    recommendations.push(
      makeRecommendation({
        id: "merchandising-stock",
        title: "Surface inventory alternatives for out-of-stock SKUs",
        category: "Merchandising",
        evidence: `${outOfStockHeavy.length} sampled products have 0 in-stock variants despite existing variant sets.`,
        explanation:
          "When unavailable SKUs do not route users to substitutes, merchandising leakage increases and session value drops.",
        expectedImpact: "High",
        confidence: 79,
        implementationEffort: "Medium",
        businessValue: 84,
        trafficInfluence: 72,
      }),
    );
  }

  const noRelatedSignals = snapshot.pages.filter((p) => p.type === "product").filter((p) => !/related|you may also like|recommended/i.test(p.ctas.join(" ")));
  if (noRelatedSignals.length > 0) {
    recommendations.push(
      makeRecommendation({
        id: "merchandising-cross-sell",
        title: "Add related product blocks for cross-sell",
        category: "Merchandising",
        evidence: `${noRelatedSignals.length} PDPs showed no related/recommended module cues in extracted CTA text.`,
        explanation:
          "Cross-sell modules increase product discovery depth and support average order value growth.",
        expectedImpact: "Medium",
        confidence: 73,
        implementationEffort: "Medium",
        businessValue: 77,
        trafficInfluence: 69,
      }),
    );
  }

  return recommendations;
}
