import { CrawlSnapshot, Recommendation } from "@/types/cro";
import { getHomepage, makeRecommendation } from "./helpers";

export function analyzeHomepage(snapshot: CrawlSnapshot): Recommendation[] {
  const homepage = getHomepage(snapshot);
  if (!homepage) return [];

  const recommendations: Recommendation[] = [];

  if (homepage.h1.length === 0 || homepage.h1[0].split(/\s+/).length < 5) {
    recommendations.push(
      makeRecommendation({
        id: "homepage-value-prop",
        title: "Strengthen homepage value proposition clarity",
        category: "Homepage",
        evidence: `Homepage H1 count is ${homepage.h1.length}. Primary H1 text length is ${homepage.h1[0]?.split(/\s+/).length ?? 0} words on ${homepage.url}.`,
        explanation:
          "Short or missing hero headline often makes first-time visitors work harder to understand the offer, reducing progression into collections and PDPs.",
        expectedImpact: "High",
        confidence: 84,
        implementationEffort: "Low",
        businessValue: 88,
        trafficInfluence: 95,
      }),
    );
  }

  if (!homepage.hasTrustKeywords) {
    recommendations.push(
      makeRecommendation({
        id: "homepage-trust",
        title: "Add trust messaging above first scroll",
        category: "Trust",
        evidence: `No trust keywords (secure checkout, guarantee, returns, free shipping) were detected in homepage copy at ${homepage.url}.`,
        explanation:
          "Visitors arriving cold need immediate risk-reduction cues. Missing trust anchors can suppress click-through to product detail pages.",
        expectedImpact: "Medium",
        confidence: 79,
        implementationEffort: "Low",
        businessValue: 80,
        trafficInfluence: 90,
      }),
    );
  }

  if (snapshot.navigation.primaryMenuItems.length > 9) {
    recommendations.push(
      makeRecommendation({
        id: "homepage-nav-complexity",
        title: "Reduce navigation complexity in primary header",
        category: "Homepage",
        evidence: `Detected ${snapshot.navigation.primaryMenuItems.length} primary navigation items: ${snapshot.navigation.primaryMenuItems.slice(0, 8).join(", ")}.`,
        explanation:
          "High choice density in top navigation can increase cognitive load and reduce focused category exploration.",
        expectedImpact: "Medium",
        confidence: 76,
        implementationEffort: "Medium",
        businessValue: 72,
        trafficInfluence: 82,
      }),
    );
  }

  if (!homepage.hasOgTags || !homepage.hasSchema) {
    recommendations.push(
      makeRecommendation({
        id: "homepage-metadata",
        title: "Improve homepage metadata completeness",
        category: "Technical",
        evidence: `Homepage hasOgTags=${homepage.hasOgTags}, hasSchema=${homepage.hasSchema}.`,
        explanation:
          "Incomplete OpenGraph or schema coverage can reduce merchandising quality in shared links and rich snippets.",
        expectedImpact: "Low",
        confidence: 74,
        implementationEffort: "Low",
        businessValue: 55,
        trafficInfluence: 68,
      }),
    );
  }

  return recommendations;
}
