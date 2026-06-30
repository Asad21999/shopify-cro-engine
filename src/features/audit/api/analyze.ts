import { normalizeStoreUrl } from "@/lib/url";
import { postJson } from "@/api/http-client";
import { AuditReport } from "@/types/cro";

export interface AnalyzePayload {
  storeUrl: string;
  competitorUrl?: string;
}

export async function analyzeStore(payload: AnalyzePayload): Promise<AuditReport> {
  const body = {
    storeUrl: normalizeStoreUrl(payload.storeUrl),
    competitorUrl: payload.competitorUrl ? normalizeStoreUrl(payload.competitorUrl) : undefined,
  };
  return postJson<AuditReport>("/api/analyze", body);
}
