import pLimit from "p-limit";
import { normalizeStoreUrl } from "@/lib/url";
import { CrawlPage, CrawlSnapshot, NavigationRecord, SiteHints } from "@/types/cro";
import { median } from "@/utils/text";
import { discoverUrlsFromSitemaps, fetchRobotsAndSitemaps } from "./discovery";
import { extractNavigationFromHome, extractPage } from "./extract";
import { fetchWithTimeout } from "./fetcher";
import { fetchRenderedHtmlWithPlaywright } from "./playwright-fallback";
import { detectShopify, fetchShopifyProductsFromProductUrls } from "./shopify";

export interface CrawlProgress {
  step: string;
}

export async function crawlStore(
  inputUrl: string,
  onProgress?: (progress: CrawlProgress) => void,
): Promise<CrawlSnapshot> {
  const storeUrl = normalizeStoreUrl(inputUrl);
  const origin = new URL(storeUrl).origin;

  onProgress?.({ step: "Reading robots.txt and sitemap.xml" });
  const { robotsUrl, sitemapUrls } = await fetchRobotsAndSitemaps(origin);

  onProgress?.({ step: "Discovering key URLs" });
  const discoveredUrls = await discoverUrlsFromSitemaps(sitemapUrls, origin, 90);

  const crawlTargets = new Set<string>([`${origin}/`, `${origin}/collections/all`, `${origin}/search`, `${origin}/cart`]);
  for (const url of discoveredUrls) crawlTargets.add(url);

  const pages: CrawlPage[] = [];
  const errors: string[] = [];
  const limit = pLimit(6);

  onProgress?.({ step: "Crawling pages and extracting evidence" });
  await Promise.all(
    [...crawlTargets].slice(0, 90).map((url) =>
      limit(async () => {
        try {
          const res = await fetchWithTimeout(url, 15000);
          if (!res.ok) {
            pages.push(extractPage(url, res.status, "<html><body></body></html>"));
            return;
          }
          let html = await res.text();
          if (html.length < 800) {
            const rendered = await fetchRenderedHtmlWithPlaywright(url);
            if (rendered) html = rendered;
          }
          pages.push(extractPage(url, res.status, html));
        } catch (error) {
          errors.push(`${url}: ${(error as Error).message}`);
        }
      }),
    ),
  );

  const homepage = pages.find((p) => p.type === "homepage");
  const navigation: NavigationRecord = homepage
    ? extractNavigationFromHome(
        await (async () => {
          try {
            const res = await fetchWithTimeout(homepage.url, 12000);
            return res.ok ? await res.text() : "<html></html>";
          } catch {
            return "<html></html>";
          }
        })(),
      )
    : { primaryMenuItems: [], footerLinks: [], policyLinks: [] };

  onProgress?.({ step: "Collecting Shopify product JSON endpoints" });
  const productUrls = pages.filter((p) => p.type === "product").map((p) => p.url);
  const products = await fetchShopifyProductsFromProductUrls(productUrls);

  const isShopifyLikely =
    products.length > 0 ||
    Boolean(
      homepage &&
        (homepage.evidenceSnippets.some((s) => /shopify/i.test(s)) ||
          homepage.internalLinks.some((l) => l.includes("/products/"))),
    ) ||
    (async () => {
      try {
        const res = await fetchWithTimeout(`${origin}/`, 8000);
        if (!res.ok) return false;
        return detectShopify(await res.text());
      } catch {
        return false;
      }
    })();

  const lazyRatios: number[] = pages.map((p) => {
    const hint = p.evidenceSnippets.find((e) => e.includes("lazy"));
    return hint ? 1 : 0;
  });

  const siteHints: SiteHints = {
    lazyLoadedImagesRatio: lazyRatios.length ? lazyRatios.reduce((a, b) => a + b, 0) / lazyRatios.length : 0,
    scriptCountMedian: median(
      pages.map((p) => {
        const scriptHint = p.evidenceSnippets.find((e) => /script/i.test(e));
        return scriptHint ? 1 : 0;
      }),
    ),
    largeImagePages: pages.filter((p) => p.imageCount > 35).map((p) => p.url),
    missingMetaDescriptionPages: pages.filter((p) => !p.description).map((p) => p.url),
    brokenCandidateLinks: pages
      .filter((p) => p.status >= 400)
      .map((p) => `${p.url} (status ${p.status})`),
  };

  return {
    storeUrl,
    origin,
    isShopifyLikely: await isShopifyLikely,
    robotsTxtUrl: robotsUrl,
    sitemapUrls,
    crawledAt: new Date().toISOString(),
    pages,
    products,
    navigation,
    siteHints,
    errors,
  };
}
