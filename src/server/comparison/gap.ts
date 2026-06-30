import { ComparisonReport, CrawlSnapshot } from "@/types/cro";

export function buildComparisonReport(base: CrawlSnapshot, competitor: CrawlSnapshot): ComparisonReport {
  const gaps: ComparisonReport["gaps"] = [];

  const baseStickyShare = share(base.pages.filter((p) => p.type === "product"), (p) => p.hasStickyAtcHint);
  const competitorStickyShare = share(
    competitor.pages.filter((p) => p.type === "product"),
    (p) => p.hasStickyAtcHint,
  );

  gaps.push({
    area: "Product UX",
    severity:
      competitorStickyShare > baseStickyShare ? "Gap" : competitorStickyShare < baseStickyShare ? "Advantage" : "Parity",
    finding: "Sticky add-to-cart implementation coverage",
    evidence: `Your PDP sticky ATC coverage: ${pct(baseStickyShare)} vs competitor: ${pct(competitorStickyShare)}.`,
  });

  const baseTrustShare = share(base.pages, (p) => p.hasTrustKeywords);
  const competitorTrustShare = share(competitor.pages, (p) => p.hasTrustKeywords);

  gaps.push({
    area: "Trust",
    severity:
      competitorTrustShare > baseTrustShare ? "Gap" : competitorTrustShare < baseTrustShare ? "Advantage" : "Parity",
    finding: "Trust messaging coverage across crawled pages",
    evidence: `Your trust-keyword page coverage: ${pct(baseTrustShare)} vs competitor: ${pct(competitorTrustShare)}.`,
  });

  const baseReviewShare = share(base.pages.filter((p) => p.type === "product"), (p) => p.hasReviewWidgets);
  const competitorReviewShare = share(
    competitor.pages.filter((p) => p.type === "product"),
    (p) => p.hasReviewWidgets,
  );

  gaps.push({
    area: "Social Proof",
    severity:
      competitorReviewShare > baseReviewShare ? "Gap" : competitorReviewShare < baseReviewShare ? "Advantage" : "Parity",
    finding: "PDP review widget signal coverage",
    evidence: `Your PDP review signal coverage: ${pct(baseReviewShare)} vs competitor: ${pct(competitorReviewShare)}.`,
  });

  gaps.push({
    area: "Navigation",
    severity:
      competitor.navigation.primaryMenuItems.length < base.navigation.primaryMenuItems.length
        ? "Gap"
        : competitor.navigation.primaryMenuItems.length > base.navigation.primaryMenuItems.length
          ? "Advantage"
          : "Parity",
    finding: "Primary navigation complexity",
    evidence: `Your header menu item count: ${base.navigation.primaryMenuItems.length}; competitor: ${competitor.navigation.primaryMenuItems.length}.`,
  });

  return {
    competitorUrl: competitor.storeUrl,
    gaps,
  };
}

function share<T>(list: T[], fn: (value: T) => boolean): number {
  if (!list.length) return 0;
  return list.filter(fn).length / list.length;
}

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}
