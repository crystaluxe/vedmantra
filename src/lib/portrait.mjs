// Request the thumbnail at the source. Leave non-Shopify and signed URLs intact.
export function portrait(src, width = 240) {
  if (typeof src !== "string" || !src.startsWith("https://cdn.shopify.com/")) return src;
  try {
    const url = new URL(src);
    if (!url.pathname.startsWith("/s/files/") || [...url.searchParams.keys()].some(k => !["width","v"].includes(k))) return src;
    url.searchParams.set("width", String(width));
    return url.href;
  } catch { return src; }
}
