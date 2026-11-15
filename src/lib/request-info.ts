import { createHash } from "node:crypto";

/** First address in x-forwarded-for, else the platform header. Never stored. */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-vercel-forwarded-for")?.trim() ||
    "unknown"
  );
}

export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(salt + ip).digest("hex");
}

/** Two-letter country code from Cloudflare or Vercel, else null. */
export function getCountry(headers: Headers): string | null {
  const raw = headers.get("cf-ipcountry") ?? headers.get("x-vercel-ip-country");
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || code === "XX" || code === "T1") return null;
  return code;
}

/** True when the browser is only prefetching or prerendering the URL. */
export function isPrefetch(headers: Headers): boolean {
  const values = [
    headers.get("purpose"),
    headers.get("sec-purpose"),
    headers.get("x-purpose"),
    headers.get("x-moz"),
  ];
  if (headers.get("next-router-prefetch")) return true;
  return values.some((v) => v !== null && /prefetch|prerender|preview/i.test(v));
}

export function truncate(value: string | null, max: number): string | null {
  if (value === null) return null;
  return value.length > max ? value.slice(0, max) : value;
}
