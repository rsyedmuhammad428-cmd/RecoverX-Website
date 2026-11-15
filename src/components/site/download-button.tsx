import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A plain anchor on purpose: next/link would prefetch the route and the
 * prefetch would count as a download.
 */
export function DownloadButton({
  label,
  size = "lg",
  className,
}: {
  label: string;
  size?: "sm" | "lg";
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- prefetch must never count as a download
    <a
      href="/api/download/recoverx"
      rel="nofollow"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-blue-500 font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400",
        size === "lg" ? "h-13 px-7 text-base" : "h-9 px-4 text-sm",
        className,
      )}
    >
      <Download aria-hidden className={size === "lg" ? "size-5" : "size-4"} />
      {label}
    </a>
  );
}
