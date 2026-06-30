"use client";

import { motion } from "framer-motion";
import { AuditForm } from "@/components/dashboard/audit-form";
import { LoadingState } from "@/components/dashboard/loading-state";
import { OverviewCards } from "@/components/dashboard/overview-cards";
import { ResultsPanel } from "@/components/dashboard/results-panel";
import { useRunAudit } from "@/features/audit/hooks/use-run-audit";
import { getTopPriority } from "@/services/report-metrics";

export default function Home() {
  const runAudit = useRunAudit();

  return (
    <div className="grid-atmosphere min-h-screen">
      <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Shopify CRO Platform</p>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 md:text-3xl">
              Opportunity Engine
            </h1>
          </div>
          {/* <ThemeToggle /> */}
        </div>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid gap-6 lg:grid-cols-[1.25fr_2fr]"
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Enter a Shopify URL to run an evidence-based crawl across homepage, collections, products, cart,
              navigation and merchandising signals. Every recommendation is tied to extracted page evidence.
            </p>

            <AuditForm
              isPending={runAudit.isPending}
              onSubmit={(values) => {
                runAudit.mutate({
                  storeUrl: values.storeUrl,
                  competitorUrl: values.competitorUrl || undefined,
                });
              }}
            />

            <LoadingState active={runAudit.isPending} />

            {runAudit.isError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {(runAudit.error as Error).message}
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            {runAudit.data ? (
              <>
                <OverviewCards
                  overallCroScore={runAudit.data.overallCroScore}
                  topPriority={getTopPriority(runAudit.data)}
                  revenueOpportunityEstimate={runAudit.data.revenueOpportunityEstimate}
                />
                <ResultsPanel report={runAudit.data} />
              </>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white/80 p-6 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
                Results will appear here after analysis. The engine crawls sitemap and key storefront pages, collects
                product JSON where available, scores opportunities, and generates implementation-ready experiments.
              </div>
            )}
          </div>
        </motion.section>
      </main>
    </div>
  );
}
