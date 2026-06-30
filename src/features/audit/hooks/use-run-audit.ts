"use client";

import { useMutation } from "@tanstack/react-query";
import { analyzeStore, AnalyzePayload } from "@/features/audit/api/analyze";

export function useRunAudit() {
  return useMutation({
    mutationFn: (payload: AnalyzePayload) => analyzeStore(payload),
  });
}
