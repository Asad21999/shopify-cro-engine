import * as cheerio from "cheerio";
import { wordCount } from "@/utils/text";
import { CrawlPage, CrawlPageType, NavigationRecord } from "@/types/cro";

const TRUST_KEYWORDS = [
  "money-back",
  "secure checkout",
  "trusted",
  "guarantee",
  "free shipping",
  "returns",
  "ssl",
];

function detectPageType(url: string): CrawlPageType {
  const path = new URL(url).pathname.toLowerCase();
  if (path === "/" || path === "") return "homepage";
  if (path.startsWith("/products/")) return "product";
  if (path.startsWith("/collections/")) return "collection";
  if (path.startsWith("/search")) return "search";
  if (path.startsWith("/cart")) return "cart";
  if (path.includes("policy") || path.includes("shipping") || path.includes("returns")) {
    return "policy";
  }
  return "other";
}

export function extractNavigationFromHome(html: string): NavigationRecord {
  const $ = cheerio.load(html);
  const primaryMenuItems = $("header nav a, nav[role='navigation'] a")
    .slice(0, 24)
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);

  const footerLinks = $("footer a")
    .slice(0, 40)
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);

  const policyLinks = footerLinks.filter((v) => /privacy|policy|terms|shipping|refund|return/i.test(v));

  return {
    primaryMenuItems,
    footerLinks,
    policyLinks,
  };
}

export function extractPage(url: string, status: number, html: string): CrawlPage {
  const $ = cheerio.load(html);
  const textContent = $("main").text() || $("body").text() || "";

  const title = $("title").first().text().trim();
  const description = $("meta[name='description']").attr("content")?.trim() ?? "";

  const links = $("a[href]")
    .map((_, el) => $(el).attr("href")?.trim())
    .get()
    .filter((v): v is string => Boolean(v));

  const origin = new URL(url).origin;
  const internalLinks: string[] = [];
  const externalLinks: string[] = [];
  for (const href of links) {
    try {
      const abs = new URL(href, url).toString();
      if (new URL(abs).origin === origin) {
        internalLinks.push(abs);
      } else {
        externalLinks.push(abs);
      }
    } catch {
      continue;
    }
  }

  const ctas = $("a,button,input[type='submit']")
    .map((_, el) => {
      const value = $(el).text().trim() || $(el).attr("value")?.trim() || "";
      return value.replace(/\s+/g, " ");
    })
    .get()
    .filter(Boolean)
    .slice(0, 25);

  const bodyLower = textContent.toLowerCase();
  const hasTrustKeywords = TRUST_KEYWORDS.some((k) => bodyLower.includes(k));
  const hasReviewWidgets = /judge\.me|yotpo|stamped|loox|reviews?/i.test(html);
  const hasStickyAtcHint = /sticky|fixed add to cart|sticky-atc|product-form--sticky/i.test(html);
  const hasFaqSection = /faq|frequently asked/i.test(bodyLower);
  const hasShippingInfo = /shipping|delivery/i.test(bodyLower);
  const hasReturnInfo = /return|refund/i.test(bodyLower);
  const hasSchema = $("script[type='application/ld+json']").length > 0;
  const hasOgTags = $("meta[property^='og:']").length > 0;
  const hasBreadcrumbs = /breadcrumb/i.test(html) || $("[aria-label='breadcrumb']").length > 0;

  const evidenceSnippets: string[] = [];
  if (!description) evidenceSnippets.push("Missing meta description");
  if (ctas.length) evidenceSnippets.push(`Detected CTAs: ${ctas.slice(0, 3).join(", ")}`);
  if (hasReviewWidgets) evidenceSnippets.push("Review widget markers detected in DOM/scripts");
  if (hasTrustKeywords) evidenceSnippets.push("Trust keywords found in page copy");

  return {
    url,
    type: detectPageType(url),
    status,
    title,
    description,
    h1: $("h1")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean),
    ctas,
    imageCount: $("img").length,
    internalLinks: [...new Set(internalLinks)].slice(0, 120),
    externalLinks: [...new Set(externalLinks)].slice(0, 60),
    hasSchema,
    hasOgTags,
    hasBreadcrumbs,
    hasStickyAtcHint,
    hasReviewWidgets,
    hasTrustKeywords,
    hasFaqSection,
    hasShippingInfo,
    hasReturnInfo,
    textWordCount: wordCount(textContent),
    evidenceSnippets,
  };
}
