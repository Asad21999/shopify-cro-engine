export type CrawlPageType =
  | "homepage"
  | "collection"
  | "product"
  | "search"
  | "cart"
  | "policy"
  | "other";

export interface CrawlPage {
  url: string;
  type: CrawlPageType;
  status: number;
  title: string;
  description: string;
  h1: string[];
  ctas: string[];
  imageCount: number;
  internalLinks: string[];
  externalLinks: string[];
  hasSchema: boolean;
  hasOgTags: boolean;
  hasBreadcrumbs: boolean;
  hasStickyAtcHint: boolean;
  hasReviewWidgets: boolean;
  hasTrustKeywords: boolean;
  hasFaqSection: boolean;
  hasShippingInfo: boolean;
  hasReturnInfo: boolean;
  textWordCount: number;
  evidenceSnippets: string[];
}

export interface ProductRecord {
  url: string;
  handle: string;
  title: string;
  bodyHtmlWordCount: number;
  imageCount: number;
  variantCount: number;
  hasVideoHint: boolean;
  priceMin: number | null;
  priceMax: number | null;
  compareAtPriceMin: number | null;
  inStockVariantCount: number;
  tags: string[];
  vendor: string;
  productType: string;
  publishedAt: string | null;
  evidence: string[];
}

export interface NavigationRecord {
  primaryMenuItems: string[];
  footerLinks: string[];
  policyLinks: string[];
}

export interface SiteHints {
  lazyLoadedImagesRatio: number;
  scriptCountMedian: number;
  largeImagePages: string[];
  missingMetaDescriptionPages: string[];
  brokenCandidateLinks: string[];
}

export interface CrawlSnapshot {
  storeUrl: string;
  origin: string;
  isShopifyLikely: boolean;
  robotsTxtUrl: string;
  sitemapUrls: string[];
  crawledAt: string;
  pages: CrawlPage[];
  products: ProductRecord[];
  navigation: NavigationRecord;
  siteHints: SiteHints;
  errors: string[];
}

export type ImpactLevel = "Low" | "Medium" | "High";
export type EffortLevel = "Low" | "Medium" | "High";

export interface Recommendation {
  id: string;
  title: string;
  category:
    | "Overview"
    | "Homepage"
    | "Collections"
    | "Products"
    | "Cart"
    | "Merchandising"
    | "Technical"
    | "Trust";
  evidence: string;
  explanation: string;
  expectedImpact: ImpactLevel;
  confidence: number;
  implementationEffort: EffortLevel;
  businessValue: number;
  trafficInfluence: number;
  priorityScore: number;
}

export interface ExperimentBrief {
  recommendationId: string;
  hypothesis: string;
  whyItMatters: string;
  implementationSteps: string[];
  primaryKpi: string;
  secondaryKpi: string;
  expectedLift: string;
}

export interface SummaryBlock {
  executiveSummary: string;
  topOpportunities: string[];
  quickWins: string[];
  longTermImprovements: string[];
  revenueOpportunities: string[];
  conversionFrictionSummary: string[];
  strengths: string[];
  weaknesses: string[];
}

export interface CompetitorGap {
  area: string;
  finding: string;
  evidence: string;
  severity: "Advantage" | "Gap" | "Parity";
}

export interface ComparisonReport {
  competitorUrl: string;
  gaps: CompetitorGap[];
}

export interface AuditReport {
  requestUrl: string;
  competitorUrl?: string;
  generatedAt: string;
  ai: {
    llmEnhanced: boolean;
    llmCalled: boolean;
    llmConfigured: boolean;
    provider?: "gemini" | "openai";
    model?: string;
    reason?: string;
  };
  crawl: CrawlSnapshot;
  charts: {
    recommendationDistribution: Array<{ name: string; value: number }>;
    source: "llm" | "computed";
  };
  recommendations: Recommendation[];
  summary: SummaryBlock;
  experiments: ExperimentBrief[];
  comparison?: ComparisonReport;
  overallCroScore: number;
  revenueOpportunityEstimate: string;
}
