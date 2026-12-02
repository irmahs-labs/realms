/**
 * The visitor's own address, for rate limits only (never stored). Behind
 * Cloudflare, the proxy (Caddy, trusting no proxy) sets X-Forwarded-For to
 * Cloudflare's edge, which many visitors share, so Cloudflare's
 * CF-Connecting-IP comes first. X-Forwarded-For is only for running without
 * Cloudflare, as locally.
 */
export const clientAddress = (headers: Headers): string =>
  headers.get("cf-connecting-ip")?.trim() ||
  headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  "unknown";
