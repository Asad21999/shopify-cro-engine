import { CrawlSnapshot, Recommendation } from "@/types/cro";
import { getProducts, makeRecommendation } from "./helpers";

export function analyzeProducts(snapshot: CrawlSnapshot): Recommendation[] {
  const productPages = getProducts(snapshot);
  const recommendations: Recommendation[] = [];

  if (!productPages.length) return recommendations;

  const missingSticky = productPages.filter((p) => !p.hasStickyAtcHint);
  if (missingSticky.length >= Math.ceil(productPages.length * 0.5)) {
    recommendations.push(
      makeRecommendation({
        id: "pdp-sticky-atc",
        title: "Add sticky Add to Cart on mobile PDP",
        category: "Products",
        evidence: `${missingSticky.length}/${productPages.length} sampled PDPs had no sticky ATC hints in HTML, e.g. ${missingSticky[0].url}.`,
        explanation:
          "Sticky purchase controls keep action visible during scroll-heavy PDP sessions and typically improve add-to-cart capture.",
        expectedImpact: "High",
        confidence: 86,
        implementationEffort: "Low",
        businessValue: 90,
        trafficInfluence: 88,
      }),
    );
  }

  const lowContentProducts = snapshot.products.filter((p) => p.bodyHtmlWordCount > 0 && p.bodyHtmlWordCount < 120);
  if (lowContentProducts.length > 0) {
    const sample = lowContentProducts[0];
    recommendations.push(
      makeRecommendation({
        id: "pdp-description-depth",
        title: "Expand thin product descriptions",
        category: "Products",
        evidence: `${sample.title || sample.handle} contains ${sample.bodyHtmlWordCount} words in product body HTML; ${lowContentProducts.length} sampled products are below 120 words.`,
        explanation:
          "Low-information descriptions leave key objections unresolved (fit, use cases, shipping confidence), lowering conversion intent.",
        expectedImpact: "High",
        confidence: 91,
        implementationEffort: "Medium",
        businessValue: 93,
        trafficInfluence: 84,
      }),
    );
  }

  const noReviewSignals = productPages.filter((p) => !p.hasReviewWidgets);
  if (noReviewSignals.length > 0) {
    recommendations.push(
      makeRecommendation({
        id: "pdp-reviews",
        title: "Strengthen review and rating visibility on PDP",
        category: "Trust",
        evidence: `${noReviewSignals.length}/${productPages.length} PDPs had no review widget markers detected in HTML/scripts.`,
        explanation:
          "Missing social proof near purchase decisions increases perceived risk and can suppress conversion rate.",
        expectedImpact: "High",
        confidence: 82,
        implementationEffort: "Medium",
        businessValue: 87,
        trafficInfluence: 86,
      }),
    );
  }

  const lowImagery = snapshot.products.filter((p) => p.imageCount > 0 && p.imageCount < 4);
  if (lowImagery.length > 0) {
    recommendations.push(
      makeRecommendation({
        id: "pdp-imagery",
        title: "Increase visual depth on product pages",
        category: "Products",
        evidence: `${lowImagery.length} sampled products expose fewer than 4 media images in Shopify JSON.`,
        explanation:
          "Limited visual evidence can reduce confidence, especially on mobile where tactile evaluation is impossible.",
        expectedImpact: "Medium",
        confidence: 77,
        implementationEffort: "Medium",
        businessValue: 74,
        trafficInfluence: 79,
      }),
    );
  }

  return recommendations;
}
