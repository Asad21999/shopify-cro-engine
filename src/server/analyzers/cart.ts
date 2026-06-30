import { CrawlSnapshot, Recommendation } from "@/types/cro";
import { getCart, makeRecommendation } from "./helpers";

export function analyzeCart(snapshot: CrawlSnapshot): Recommendation[] {
  const cart = getCart(snapshot);
  if (!cart) return [];

  const recommendations: Recommendation[] = [];

  if (!cart.hasTrustKeywords) {
    recommendations.push(
      makeRecommendation({
        id: "cart-trust",
        title: "Add trust and reassurance copy inside cart",
        category: "Cart",
        evidence: `Cart page ${cart.url} did not include trust keywords such as secure checkout, guarantees, or return reassurance in visible text.`,
        explanation:
          "Shoppers at checkout intent still evaluate risk. Missing reassurance in-cart can increase abandonment before checkout click.",
        expectedImpact: "High",
        confidence: 83,
        implementationEffort: "Low",
        businessValue: 89,
        trafficInfluence: 70,
      }),
    );
  }

  if (!cart.ctas.some((cta) => /checkout/i.test(cta))) {
    recommendations.push(
      makeRecommendation({
        id: "cart-checkout-cta",
        title: "Clarify checkout entry CTA visibility",
        category: "Cart",
        evidence: `No button or link text containing 'checkout' was detected among cart controls on ${cart.url}.`,
        explanation:
          "If checkout action is unclear or visually buried, intent leaks at one of the highest commercial moments.",
        expectedImpact: "High",
        confidence: 88,
        implementationEffort: "Low",
        businessValue: 94,
        trafficInfluence: 65,
      }),
    );
  }

  if (!/free shipping|shipping/i.test(cart.evidenceSnippets.join(" "))) {
    recommendations.push(
      makeRecommendation({
        id: "cart-shipping-progress",
        title: "Introduce shipping progress incentive in cart",
        category: "Cart",
        evidence: `No shipping threshold or progress style messaging markers were detected in cart text extraction for ${cart.url}.`,
        explanation:
          "Shipping progress bars frequently increase AOV by nudging users toward threshold-based basket expansion.",
        expectedImpact: "Medium",
        confidence: 75,
        implementationEffort: "Medium",
        businessValue: 78,
        trafficInfluence: 60,
      }),
    );
  }

  return recommendations;
}
