import { CrawlSnapshot, EffortLevel, ImpactLevel, Recommendation } from "@/types/cro";
import { computePriorityScore } from "@/utils/score";

export function makeRecommendation(input: {
  id: string;
  title: string;
  category: Recommendation["category"];
  evidence: string;
  explanation: string;
  expectedImpact: ImpactLevel;
  confidence: number;
  implementationEffort: EffortLevel;
  businessValue: number;
  trafficInfluence: number;
}): Recommendation {
  return {
    ...input,
    priorityScore: computePriorityScore({
      impact: input.expectedImpact,
      confidence: input.confidence,
      effort: input.implementationEffort,
      businessValue: input.businessValue,
      trafficInfluence: input.trafficInfluence,
    }),
  };
}

export function getHomepage(snapshot: CrawlSnapshot) {
  return snapshot.pages.find((p) => p.type === "homepage");
}

export function getProducts(snapshot: CrawlSnapshot) {
  return snapshot.pages.filter((p) => p.type === "product");
}

export function getCollections(snapshot: CrawlSnapshot) {
  return snapshot.pages.filter((p) => p.type === "collection");
}

export function getCart(snapshot: CrawlSnapshot) {
  return snapshot.pages.find((p) => p.type === "cart");
}
