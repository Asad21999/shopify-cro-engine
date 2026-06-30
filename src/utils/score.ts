import { EffortLevel, ImpactLevel } from "@/types/cro";

const impactWeight: Record<ImpactLevel, number> = {
  Low: 0.4,
  Medium: 0.7,
  High: 1,
};

const effortWeight: Record<EffortLevel, number> = {
  Low: 1,
  Medium: 0.7,
  High: 0.4,
};

export function computePriorityScore(input: {
  impact: ImpactLevel;
  confidence: number;
  effort: EffortLevel;
  businessValue: number;
  trafficInfluence: number;
}): number {
  const impact = impactWeight[input.impact] * 35;
  const confidence = Math.max(0, Math.min(100, input.confidence)) * 0.25;
  const effort = effortWeight[input.effort] * 15;
  const business = Math.max(0, Math.min(100, input.businessValue)) * 0.15;
  const traffic = Math.max(0, Math.min(100, input.trafficInfluence)) * 0.1;
  return Math.round(Math.max(0, Math.min(100, impact + confidence + effort + business + traffic)));
}
