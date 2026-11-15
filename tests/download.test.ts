import { describe, expect, it, vi } from "vitest";
import { handleDownload, type DownloadDeps, type NewDownload } from "@/lib/download";

const INSTALLER = "https://downloads.example.com/RecoverX-Setup-9.9.9.exe";
const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

type StoredRow = NewDownload & { createdAt: Date };

function setup(options: { failInsert?: boolean; now?: () => Date } = {}) {
  const rows: StoredRow[] = [];
  let clock = options.now ?? (() => new Date("2026-11-15T10:00:00Z"));
  const logError = vi.fn();
  const deps: DownloadDeps = {
    salt: "unit-test-salt",
    resolveProduct: (p) => (p === "recoverx" ? { url: INSTALLER, version: "9.9.9" } : null),
    now: () => clock(),
    logError,
    store: {
      async existsSince(ipHash, version, since) {
        return rows.some((r) => r.ipHash === ipHash && r.version === version && r.createdAt >= since);
      },
      async insert(row) {
        if (options.failInsert) throw new Error("database is down");
        rows.push({ ...row, createdAt: clock() });
      },
    },
  };
  return {
    rows,
    deps,
    logError,
    setNow(date: Date) {
      clock = () => date;
    },
  };
}

function request(init: { method?: string; headers?: Record<string, string> } = {}) {
  return new Request("https://recoverx.example/api/download/recoverx", {
    method: init.method ?? "GET",
    headers: {
      "user-agent": CHROME_UA,
      "x-forwarded-for": "203.0.113.7, 10.0.0.1",
      ...init.headers,
    },
  });
}

describe("download route", () => {
  it("logs one row and redirects to the installer without caching", async () => {
    const { rows, deps } = setup();
    const res = await handleDownload(
      request({ headers: { "cf-ipcountry": "pk", referer: "https://google.com/" } }),
      "recoverx",
      deps,
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(INSTALLER);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      product: "recoverx",
      version: "9.9.9",
      country: "PK",
      isBot: false,
      referrer: "https://google.com/",
    });
  });

  it("never stores the raw IP address", async () => {
    const { rows, deps } = setup();
    await handleDownload(request(), "recoverx", deps);
    const serialized = JSON.stringify(rows);
    expect(serialized).not.toContain("203.0.113.7");
    expect(rows[0]?.ipHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("does not log HEAD requests but still redirects", async () => {
    const { rows, deps } = setup();
    const res = await handleDownload(request({ method: "HEAD" }), "recoverx", deps);
    expect(res.status).toBe(302);
    expect(rows).toHaveLength(0);
  });

  it.each([
    ["purpose", "prefetch"],
    ["sec-purpose", "prefetch;prerender"],
    ["x-moz", "prefetch"],
    ["next-router-prefetch", "1"],
  ])("does not log when %s indicates a prefetch", async (header, value) => {
    const { rows, deps } = setup();
    const res = await handleDownload(request({ headers: { [header]: value } }), "recoverx", deps);
    expect(res.status).toBe(302);
    expect(rows).toHaveLength(0);
  });

  it("returns 404 for an unknown product", async () => {
    const { rows, deps } = setup();
    const res = await handleDownload(request(), "other-app", deps);
    expect(res.status).toBe(404);
    expect(rows).toHaveLength(0);
  });

  it.each(["curl/8.5.0", "Mozilla/5.0 (compatible; Googlebot/2.1)", "Mozilla/5.0 HeadlessChrome/120.0", ""])(
    "stores bot user agent %j with isBot = true",
    async (ua) => {
      const { rows, deps } = setup();
      await handleDownload(request({ headers: { "user-agent": ua } }), "recoverx", deps);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.isBot).toBe(true);
    },
  );

  it("skips a duplicate from the same IP within 10 minutes, then logs again later", async () => {
    const { rows, deps, setNow } = setup();
    setNow(new Date("2026-11-15T10:00:00Z"));
    await handleDownload(request(), "recoverx", deps);
    setNow(new Date("2026-11-15T10:09:00Z"));
    const second = await handleDownload(request(), "recoverx", deps);
    expect(second.status).toBe(302);
    expect(rows).toHaveLength(1);
    setNow(new Date("2026-11-15T10:11:00Z"));
    await handleDownload(request(), "recoverx", deps);
    expect(rows).toHaveLength(2);
  });

  it("counts different IPs separately", async () => {
    const { rows, deps } = setup();
    await handleDownload(request(), "recoverx", deps);
    await handleDownload(request({ headers: { "x-forwarded-for": "198.51.100.1" } }), "recoverx", deps);
    expect(rows).toHaveLength(2);
  });

  it("still redirects when the database fails", async () => {
    const { deps, logError } = setup({ failInsert: true });
    const res = await handleDownload(request(), "recoverx", deps);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(INSTALLER);
    expect(logError).toHaveBeenCalledOnce();
  });
});

describe("download route handler wiring", () => {
  it("uses env vars for the redirect target and version", async () => {
    const created: NewDownload[] = [];
    vi.doMock("@/lib/db", () => ({
      getPrisma: () => ({
        download: {
          findFirst: async () => null,
          create: async ({ data }: { data: NewDownload }) => {
            created.push(data);
          },
        },
      }),
    }));
    const { GET } = await import("@/app/api/download/[product]/route");
    const res = await GET(request(), { params: Promise.resolve({ product: "recoverx" }) });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(process.env.RECOVERX_INSTALLER_URL);
    expect(created[0]?.version).toBe(process.env.RECOVERX_VERSION);
    vi.doUnmock("@/lib/db");
  });
});
