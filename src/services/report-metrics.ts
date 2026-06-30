import { AuditReport } from "@/types/cro";

export function getTopPriority(report: AuditReport): number {
  return report.recommendations[0]?.priorityScore ?? 0;
}

export function getCategoryCounts(report: AuditReport): Record<string, number> {
  return report.recommendations.reduce<Record<string, number>>((acc, rec) => {
    acc[rec.category] = (acc[rec.category] ?? 0) + 1;
    return acc;
  }, {});
}
