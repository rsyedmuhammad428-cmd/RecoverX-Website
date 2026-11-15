import { getPrisma } from "@/lib/db";
import { handleDownload, type DownloadDeps, type ProductTarget } from "@/lib/download";
import { getEnv } from "@/lib/env";

function resolveProduct(product: string): ProductTarget | null {
  if (product !== "recoverx") return null;
  const env = getEnv();
  return { url: env.RECOVERX_INSTALLER_URL, version: env.RECOVERX_VERSION };
}

function deps(): DownloadDeps {
  return {
    salt: getEnv().IP_HASH_SALT,
    resolveProduct,
    store: {
      async existsSince(ipHash, version, since) {
        const row = await getPrisma().download.findFirst({
          where: { ipHash, version, createdAt: { gte: since } },
          select: { id: true },
        });
        return row !== null;
      },
      async insert(row) {
        await getPrisma().download.create({ data: row });
      },
    },
  };
}

export async function GET(request: Request, ctx: RouteContext<"/api/download/[product]">) {
  const { product } = await ctx.params;
  return handleDownload(request, product, deps());
}

export async function HEAD(request: Request, ctx: RouteContext<"/api/download/[product]">) {
  const { product } = await ctx.params;
  return handleDownload(request, product, deps());
}
