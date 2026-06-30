export async function fetchRenderedHtmlWithPlaywright(url: string): Promise<string | null> {
  try {
    const { chromium } = await import("playwright-core");
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;
    if (!executablePath) {
      return null;
    }

    const browser = await chromium.launch({ executablePath, headless: true });
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    const html = await page.content();
    await browser.close();
    return html;
  } catch {
    return null;
  }
}
