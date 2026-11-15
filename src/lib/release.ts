import { getEnv } from "@/lib/env";

export interface ReleaseInfo {
  version: string;
  releaseDate: string | null; // formatted, e.g. "14 November 2026"
  releaseDateIso: string | null;
  sha256: string | null;
}

/** Public release facts. The installer URL itself is never exposed. */
export function getReleaseInfo(): ReleaseInfo {
  const env = getEnv();
  const iso = env.RECOVERX_RELEASE_DATE ?? null;
  return {
    version: env.RECOVERX_VERSION,
    releaseDateIso: iso,
    releaseDate: iso
      ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(
          new Date(`${iso}T00:00:00Z`),
        )
      : null,
    sha256: env.RECOVERX_INSTALLER_SHA256?.toLowerCase() ?? null,
  };
}
