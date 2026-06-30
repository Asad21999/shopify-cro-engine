import pLimit from "p-limit";
import { ProductRecord } from "@/types/cro";
import { wordCount } from "@/utils/text";
import { fetchWithTimeout } from "./fetcher";

export function detectShopify(html: string): boolean {
  return /cdn\.shopify\.com|Shopify\.theme|Shopify\.|myshopify\.com/i.test(html);
}

export async function fetchShopifyProductsFromProductUrls(productUrls: string[]): Promise<ProductRecord[]> {
  const limit = pLimit(5);

  const tasks = productUrls.slice(0, 40).map((url) =>
    limit(async () => {
      try {
        const jsonUrl = `${url.replace(/\/$/, "")}.js`;
        const res = await fetchWithTimeout(jsonUrl, 10000);
        if (!res.ok) return null;
        const raw = (await res.json()) as {
          handle?: string;
          title?: string;
          body_html?: string;
          images?: { src?: string }[];
          media?: unknown[];
          variants?: { available?: boolean; price?: string; compare_at_price?: string }[];
          tags?: string[];
          vendor?: string;
          type?: string;
          published_at?: string;
        };

        const variants = raw.variants ?? [];
        const prices = variants
          .map((v) => Number(v.price) / 100)
          .filter((n) => Number.isFinite(n));
        const compare = variants
          .map((v) => Number(v.compare_at_price) / 100)
          .filter((n) => Number.isFinite(n));

        return {
          url,
          handle: raw.handle ?? "",
          title: raw.title ?? "",
          bodyHtmlWordCount: wordCount((raw.body_html ?? "").replace(/<[^>]+>/g, " ")),
          imageCount: (raw.images ?? []).length,
          variantCount: variants.length,
          hasVideoHint: (raw.media ?? []).length > (raw.images ?? []).length,
          priceMin: prices.length ? Math.min(...prices) : null,
          priceMax: prices.length ? Math.max(...prices) : null,
          compareAtPriceMin: compare.length ? Math.min(...compare) : null,
          inStockVariantCount: variants.filter((v) => Boolean(v.available)).length,
          tags: raw.tags ?? [],
          vendor: raw.vendor ?? "",
          productType: raw.type ?? "",
          publishedAt: raw.published_at ?? null,
          evidence: [
            `Product JSON endpoint available at ${jsonUrl}`,
            `Variants found: ${variants.length}`,
          ],
        } satisfies ProductRecord;
      } catch {
        return null;
      }
    }),
  );

  const products = (await Promise.all(tasks)).filter((p): p is ProductRecord => Boolean(p));
  return products;
}
