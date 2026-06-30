export function normalizeStoreUrl(input: string): string {
  const value = input.trim();
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  const parsed = new URL(withProtocol);
  parsed.hash = "";
  parsed.search = "";
  parsed.pathname = parsed.pathname === "/" ? "/" : parsed.pathname.replace(/\/$/, "");
  return parsed.toString();
}

export function sameOrigin(a: string, b: string) {
  return new URL(a).origin === new URL(b).origin;
}

export function toAbsolute(baseUrl: string, maybeRelative: string): string | null {
  try {
    return new URL(maybeRelative, baseUrl).toString();
  } catch {
    return null;
  }
}
