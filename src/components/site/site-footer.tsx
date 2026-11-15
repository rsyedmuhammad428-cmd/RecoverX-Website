import Image from "next/image";
import { footer } from "@/lib/content";

export function SiteFooter() {
  return (
    <footer className="site border-t border-white/10 bg-background text-sm text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Image src="/images/logo.png" alt="" width={28} height={28} className="rounded-md" />
          <div>
            <p className="font-medium text-slate-200">{footer.copyright}</p>
            <p className="text-xs">{footer.poweredBy}</p>
          </div>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {footer.links.map((link) => (
            <a key={link.href} href={link.href} className="transition-colors hover:text-slate-100">
              {link.label}
            </a>
          ))}
          {/* Plain link: no prefetch, no account UI for visitors. */}
          <a
            href="/admin/login"
            rel="nofollow"
            className="text-xs text-slate-600 transition-colors hover:text-slate-400"
          >
            {footer.adminLabel}
          </a>
        </nav>
      </div>
    </footer>
  );
}
