import { toAbsolute } from "@/lib/url";
import { fetchWithTimeout } from "./fetcher";

export async function fetchRobotsAndSitemaps(origin: string): Promise<{
  robotsUrl: string;
  sitemapUrls: string[];
}> {
  const robotsUrl = `${origin}/robots.txt`;
  const sitemapUrls = new Set<string>([`${origin}/sitemap.xml`]);

  try {
    const robots = await fetchWithTimeout(robotsUrl, 8000);
    if (robots.ok) {
      const text = await robots.text();
      const matches = text.match(/^sitemap:\s*(.+)$/gim) ?? [];
      for (const line of matches) {
        const value = line.split(":").slice(1).join(":").trim();
        const abs = toAbsolute(origin, value);
        if (abs) sitemapUrls.add(abs);
      }
    }
  } catch {
    // robots is optional
  }

  return { robotsUrl, sitemapUrls: [...sitemapUrls] };
}

export async function discoverUrlsFromSitemaps(
  sitemapUrls: string[],
  origin: string,
  limit = 80,
): Promise<string[]> {
  const urls = new Set<string>([`${origin}/`]);

  for (const sitemapUrl of sitemapUrls.slice(0, 6)) {
    try {
      const res = await fetchWithTimeout(sitemapUrl, 12000);
      if (!res.ok) continue;
      const xml = await res.text();

      const nested = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gim)]
        .map((m) => m[1].trim())
        .filter((u) => u.includes(".xml"));
      for (const n of nested.slice(0, 8)) {
        sitemapUrls.push(n);
      }

      const found = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gim)]
        .map((m) => m[1].trim())
        .filter((u) => u.startsWith(origin));
      for (const url of found) {
        if (urls.size >= limit) break;
        urls.add(url.replace(/\/$/, "") || `${origin}/`);
      }
    } catch {
      // continue to next sitemap
    }
    if (urls.size >= limit) break;
  }

  return [...urls].slice(0, limit);
}
