"use client";

import dynamic from "next/dynamic";
import { Download } from "lucide-react";
import { AuditReport } from "@/types/cro";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RecommendationList } from "@/components/dashboard/recommendation-list";
import { exportCsv, exportJson, exportMarkdown, exportPdf } from "@/utils/export";

const RecommendationChart = dynamic(
  () => import("@/components/dashboard/recommendation-chart").then((m) => m.RecommendationChart),
  {
    ssr: false,
  },
);

const CATEGORY_TABS = [
  "Overview",
  "Homepage",
  "Collections",
  "Products",
  "Cart",
  "Merchandising",
  "Competitor",
  "Experiments",
];

export function ResultsPanel({ report }: { report: AuditReport }) {
  const recommendationById = new Map(report.recommendations.map((rec) => [rec.id, rec]));
  const chartData = report.charts.recommendationDistribution;

  return (
    <Tabs defaultValue="Overview" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          {CATEGORY_TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab}>
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void exportPdf(report)}>
            <Download className="h-4 w-4" /> PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportMarkdown(report)}>
            <Download className="h-4 w-4" /> Markdown
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportJson(report)}>
            <Download className="h-4 w-4" /> JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => void exportCsv(report)}>
            <Download className="h-4 w-4" /> CSV
          </Button>
        </div>
      </div>

      <TabsContent value="Overview" className="space-y-4">
        
        <Card>
          <CardHeader>
            <CardTitle>Recommendation Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
          
            <RecommendationChart data={chartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>LLM CRO Insights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <p className="font-medium text-slate-900">Executive Summary</p>
            <p>{report.summary.executiveSummary}</p>

            <p className="font-medium text-slate-900">Top Opportunities</p>
            <ul className="space-y-2">
              {report.summary.topOpportunities.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>

            <p className="font-medium text-slate-900">Quick Wins</p>
            <ul className="space-y-2">
              {report.summary.quickWins.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>

            <p className="font-medium text-slate-900">Long-Term Improvements</p>
            <ul className="space-y-2">
              {report.summary.longTermImprovements.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>

            <p className="font-medium text-slate-900">Revenue Opportunities</p>
            <ul className="space-y-2">
              {report.summary.revenueOpportunities.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>

            <p className="font-medium text-slate-900">Conversion Friction Summary</p>
            <ul className="space-y-2">
              {report.summary.conversionFrictionSummary.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>

            <p className="font-medium text-slate-900">Store Strengths</p>
            <ul className="space-y-2">
              {report.summary.strengths.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>

            <p className="font-medium text-slate-900">Store Weaknesses</p>
            <ul className="space-y-2">
              {report.summary.weaknesses.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </TabsContent>

      {CATEGORY_TABS.filter((v) => !["Overview", "Competitor", "Experiments"].includes(v)).map((tab) => (
        <TabsContent key={tab} value={tab}>
          <RecommendationList
            recommendations={report.recommendations.filter((r) =>
              tab === "Homepage"
                ? r.category === "Homepage" || r.category === "Trust"
                : tab === "Collections"
                  ? r.category === "Collections"
                  : tab === "Products"
                    ? r.category === "Products" || r.category === "Trust"
                    : tab === "Cart"
                      ? r.category === "Cart"
                      : r.category === "Merchandising",
            )}
          />
        </TabsContent>
      ))}

      <TabsContent value="Competitor">
        <Card>
          <CardHeader>
            <CardTitle>Competitor Gap Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            {report.comparison ? (
              report.comparison.gaps.map((gap) => (
                <div key={`${gap.area}-${gap.finding}`} className="rounded-xl border border-slate-200 p-3">
                  <p className="font-medium text-slate-900">{gap.area}: {gap.finding}</p>
                  <p>{gap.evidence}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{gap.severity}</p>
                </div>
              ))
            ) : (
              <p>No competitor URL provided.</p>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="Experiments">
        <Card>
          <CardHeader>
            <CardTitle>Top 10 LLM Experiment Briefs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            {report.experiments.map((exp) => (
              <div key={exp.recommendationId} className="rounded-xl border border-slate-200 p-3">
                <p className="font-medium text-slate-900">Hypothesis: {exp.hypothesis}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">
                  Recommendation: {recommendationById.get(exp.recommendationId)?.title ?? exp.recommendationId}
                </p>
                {recommendationById.get(exp.recommendationId)?.evidence ? (
                  <p className="mt-1">Evidence: {recommendationById.get(exp.recommendationId)?.evidence}</p>
                ) : null}
                <p className="mt-1">{exp.whyItMatters}</p>
                <p className="mt-2 font-medium text-slate-900">Implementation Steps</p>
                <ul className="space-y-1">
                  {exp.implementationSteps.map((step) => (
                    <li key={step}>• {step}</li>
                  ))}
                </ul>
                <p className="mt-1">Primary KPI: {exp.primaryKpi}</p>
                <p>Secondary KPI: {exp.secondaryKpi}</p>
                <p>Expected Lift: {exp.expectedLift}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
