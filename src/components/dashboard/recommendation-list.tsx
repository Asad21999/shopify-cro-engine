"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { ChevronDown, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Recommendation } from "@/types/cro";
import { useAuditStore } from "@/features/audit/store/use-audit-store";

function impactVariant(value: Recommendation["expectedImpact"]) {
  if (value === "High") return "high" as const;
  if (value === "Medium") return "medium" as const;
  return "low" as const;
}

export function RecommendationList({ recommendations }: { recommendations: Recommendation[] }) {
  const { query, category, sortBy, setQuery, setCategory, setSortBy } = useAuditStore();

  const categories = useMemo(
    () => ["All", ...new Set(recommendations.map((r) => r.category))],
    [recommendations],
  );

  const filtered = useMemo(() => {
    return recommendations
      .filter((r) => (category === "All" ? true : r.category === category))
      .filter((r) => `${r.title} ${r.evidence} ${r.explanation}`.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => (sortBy === "priority" ? b.priorityScore - a.priorityScore : b.confidence - a.confidence));
  }, [recommendations, category, query, sortBy]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <Input className="pl-9" placeholder="Search recommendations" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        <select
          className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "priority" | "confidence")}
        >
          <option value="priority">Sort by Priority</option>
          <option value="confidence">Sort by Confidence</option>
        </select>
      </div>

      <div className="grid gap-4">
        {filtered.map((rec, i) => (
          <motion.details
            key={rec.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="group rounded-2xl border border-slate-200 bg-white p-4"
          >
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-slate-900">{rec.title}</p>
                <p className="mt-1 text-sm text-slate-600">{rec.category}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="info">Priority {rec.priorityScore}</Badge>
                <Badge variant={impactVariant(rec.expectedImpact)}>{rec.expectedImpact}</Badge>
                <ChevronDown className="h-4 w-4 text-slate-500 transition group-open:rotate-180" />
              </div>
            </summary>

            <Card className="mt-3 border-slate-100 shadow-none">
              <CardHeader>
                <CardTitle className="text-sm">Evidence</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-700">
                <p>{rec.evidence}</p>
                <p>{rec.explanation}</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="default">Confidence {rec.confidence}%</Badge>
                  <Badge variant="default">Effort {rec.implementationEffort}</Badge>
                  <Badge variant="default">Business Value {rec.businessValue}</Badge>
                  <Badge variant="default">Traffic Influence {rec.trafficInfluence}</Badge>
                </div>
              </CardContent>
            </Card>
          </motion.details>
        ))}
      </div>
    </div>
  );
}
