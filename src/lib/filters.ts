import { z } from "zod";
import type { DownloadFilters } from "@/lib/stats";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

const filterSchema = z.object({
  from: date,
  to: date,
  version: z.string().trim().max(64).optional().catch(undefined),
  country: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/)
    .optional()
    .catch(undefined),
  page: z.coerce.number().int().min(1).max(100_000).optional().catch(undefined),
});

export type ParsedFilters = DownloadFilters & { page: number };

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function first(source: ParamSource, key: string): string | undefined {
  if (source instanceof URLSearchParams) return source.get(key) || undefined;
  const value = source[key];
  return (Array.isArray(value) ? value[0] : value) || undefined;
}

export function parseFilters(source: ParamSource): ParsedFilters {
  const parsed = filterSchema.parse({
    from: first(source, "from"),
    to: first(source, "to"),
    version: first(source, "version"),
    country: first(source, "country"),
    page: first(source, "page"),
  });
  return {
    from: parsed.from,
    to: parsed.to,
    version: parsed.version || undefined,
    country: parsed.country,
    page: parsed.page ?? 1,
  };
}

/** Query string for the current filters, without the page number. */
export function filtersToQuery(filters: DownloadFilters): string {
  const params = new URLSearchParams();
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.version) params.set("version", filters.version);
  if (filters.country) params.set("country", filters.country);
  return params.toString();
}
