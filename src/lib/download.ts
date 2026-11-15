import { isBotUserAgent } from "@/lib/bots";
import { getClientIp, getCountry, hashIp, isPrefetch, truncate } from "@/lib/request-info";

export const DEDUPE_WINDOW_MS = 10 * 60 * 1000;

export interface ProductTarget {
  url: string;
  version: string;
}

export interface NewDownload {
  product: string;
  version: string;
  country: string | null;
  ipHash: string;
  userAgent: string | null;
  referrer: string | null;
  isBot: boolean;
}

export interface DownloadStore {
  existsSince(ipHash: string, version: string, since: Date): Promise<boolean>;
  insert(row: NewDownload): Promise<void>;
}

export interface DownloadDeps {
  store: DownloadStore;
  salt: string;
  resolveProduct(product: string): ProductTarget | null;
  now?: () => Date;
  logError?: (message: string, error: unknown) => void;
}

function redirect(url: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: url, "Cache-Control": "no-store" },
  });
}

function notFound(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Records one download start and redirects to the installer. A HEAD request,
 * a prefetch, or a database failure never records a row, but the visitor is
 * always redirected.
 */
export async function handleDownload(
  request: Request,
  product: string,
  deps: DownloadDeps,
): Promise<Response> {
  const target = deps.resolveProduct(product);
  if (!target) return notFound();

  if (request.method !== "GET" || isPrefetch(request.headers)) {
    return redirect(target.url);
  }

  try {
    const now = deps.now?.() ?? new Date();
    const ipHash = hashIp(getClientIp(request.headers), deps.salt);
    const since = new Date(now.getTime() - DEDUPE_WINDOW_MS);
    const duplicate = await deps.store.existsSince(ipHash, target.version, since);
    if (!duplicate) {
      const userAgent = truncate(request.headers.get("user-agent"), 512);
      await deps.store.insert({
        product,
        version: target.version,
        country: getCountry(request.headers),
        ipHash,
        userAgent,
        referrer: truncate(request.headers.get("referer"), 512),
        isBot: isBotUserAgent(userAgent),
      });
    }
  } catch (error) {
    (deps.logError ?? console.error)("Failed to record download", error);
  }

  return redirect(target.url);
}
