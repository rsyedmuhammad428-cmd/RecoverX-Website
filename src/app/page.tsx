import Image from "next/image";
import {
  Check,
  ChevronDown,
  FileSearch,
  Filter,
  FolderOutput,
  HardDrive,
  History,
  Lock,
  ScanSearch,
  ShieldCheck,
  WifiOff,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { DownloadButton } from "@/components/site/download-button";
import {
  brand,
  download,
  faq,
  features,
  fileSystems,
  hero,
  howItWorks,
  nav,
  safety,
} from "@/lib/content";
import { getReleaseInfo } from "@/lib/release";

const featureIcons: LucideIcon[] = [Zap, ScanSearch, FileSearch, Filter, History, FolderOutput];
const safetyIcons: LucideIcon[] = [Lock, WifiOff];

function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={className}>
      Recover<span className="text-blue-500">X</span>
    </span>
  );
}

export default function HomePage() {
  const release = getReleaseInfo();

  return (
    <div className="site flex flex-1 flex-col bg-background text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5 font-bold tracking-tight">
            <Image src="/images/logo.png" alt="" width={32} height={32} className="rounded-lg" priority />
            <Wordmark className="text-lg" />
          </a>
          <nav aria-label="Main" className="hidden items-center gap-7 text-sm text-slate-400 md:flex">
            {nav.links.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-slate-100">
                {link.label}
              </a>
            ))}
          </nav>
          <DownloadButton label={nav.downloadLabel} size="sm" />
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-[36rem] max-w-4xl rounded-full bg-blue-600/20 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:pt-24 lg:pb-28">
            <div>
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
                <HardDrive aria-hidden className="size-3.5" />
                {hero.eyebrow}
              </p>
              <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
                <Wordmark />
              </h1>
              <p className="mt-3 text-2xl font-medium text-slate-400 sm:text-3xl">{hero.tagline}</p>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {hero.description}
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
                <DownloadButton label={hero.downloadLabel} />
                <span className="text-slate-400">
                  {hero.downloadSubLabel}
                  <span className="mx-2 text-slate-600">·</span>
                  <span className="font-mono text-sm">v{release.version}</span>
                </span>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
                {[safety.items[0].title, safety.items[1].title, fileSystems.items.join(", ")].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check aria-hidden className="size-4 text-blue-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl shadow-blue-950/50 ring-1 ring-white/5">
                <div className="flex items-center gap-1.5 border-b border-white/5 px-4 py-3">
                  <span className="size-2.5 rounded-full bg-white/15" />
                  <span className="size-2.5 rounded-full bg-white/15" />
                  <span className="size-2.5 rounded-full bg-white/15" />
                  <span className="ml-3 text-xs text-slate-500">{brand.name}</span>
                </div>
                <Image
                  src={hero.screenshot.src}
                  alt={hero.screenshot.alt}
                  width={hero.screenshot.width}
                  height={hero.screenshot.height}
                  priority
                  sizes="(min-width: 1024px) 600px, 100vw"
                  className="h-auto w-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-t border-white/5 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{features.heading}</h2>
              <p className="mt-4 text-lg text-slate-400">{features.intro}</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.items.map((feature, i) => {
                const Icon = featureIcons[i] ?? Zap;
                return (
                  <li
                    key={feature.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-blue-500/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex size-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      {feature.status === "coming-soon" && (
                        <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                          Coming soon
                        </span>
                      )}
                    </div>
                    <h3 className="mt-5 text-lg font-semibold">{feature.title}</h3>
                    <p className="mt-2 leading-relaxed text-slate-400">{feature.description}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 border-t border-white/5 bg-white/[0.02] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{howItWorks.heading}</h2>
            <ol className="mt-12 grid gap-8 md:grid-cols-3">
              {howItWorks.steps.map((step, i) => (
                <li key={step.title} className="relative">
                  <span className="flex size-12 items-center justify-center rounded-full border border-blue-500/40 bg-blue-500/10 text-lg font-bold text-blue-300">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-400">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* File systems + Safety */}
        <section className="border-t border-white/5 py-20 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{fileSystems.heading}</h2>
              <p className="mt-3 text-slate-400">{fileSystems.intro}</p>
              <ul className="mt-8 flex flex-wrap gap-3">
                {fileSystems.items.map((fs) => (
                  <li
                    key={fs}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-5 py-3 font-mono text-lg font-semibold"
                  >
                    <HardDrive aria-hidden className="size-5 text-blue-400" />
                    {fs}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-transparent p-8">
              <div className="flex items-center gap-3">
                <ShieldCheck aria-hidden className="size-7 text-blue-400" />
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{safety.heading}</h2>
              </div>
              <ul className="mt-8 space-y-6">
                {safety.items.map((item, i) => {
                  const Icon = safetyIcons[i] ?? Lock;
                  return (
                    <li key={item.title} className="flex gap-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      <div>
                        <h3 className="font-semibold">{item.title}</h3>
                        <p className="mt-1 leading-relaxed text-slate-400">{item.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-white/5 bg-white/[0.02] py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{faq.heading}</h2>
            <div className="mt-10 divide-y divide-white/10 border-y border-white/10">
              {faq.items.map((item) => (
                <details key={item.question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown
                      aria-hidden
                      className="size-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 leading-relaxed text-slate-400">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Download */}
        <section id="download" className="scroll-mt-20 border-t border-white/5 py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl border border-blue-500/30 bg-gradient-to-b from-blue-600/20 to-slate-900/40 p-8 text-center sm:p-12">
              <Image src="/images/logo.png" alt="" width={72} height={72} className="mx-auto rounded-2xl" />
              <h2 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">{download.heading}</h2>
              <p className="mt-3 text-lg text-slate-300">{download.intro}</p>
              <div className="mt-8">
                <DownloadButton label={download.buttonLabel} />
              </div>
              <dl className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-slate-400">
                <div className="flex gap-2">
                  <dt>{download.versionLabel}</dt>
                  <dd className="font-mono text-slate-200">{release.version}</dd>
                </div>
                {release.releaseDate && release.releaseDateIso && (
                  <div className="flex gap-2">
                    <dt>{download.releaseDateLabel}</dt>
                    <dd className="text-slate-200">
                      <time dateTime={release.releaseDateIso}>{release.releaseDate}</time>
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mx-auto mt-10 grid max-w-2xl gap-4 text-left">
                {release.sha256 && (
                  <div className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
                    <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                      {download.checksumLabel}
                    </p>
                    <p className="mt-2 font-mono text-xs break-all text-slate-200 sm:text-sm">{release.sha256}</p>
                    <p className="mt-3 text-xs text-slate-400">{download.checksumHelp}</p>
                    <code className="mt-1 block overflow-x-auto rounded-md bg-black/40 px-3 py-2 font-mono text-xs text-slate-300">
                      {download.checksumCommand(release.version)}
                    </code>
                  </div>
                )}
                <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-100/90">
                  {download.smartScreenNote}
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-sm font-semibold">{download.requirementsHeading}</p>
                  <ul className="mt-2 space-y-1 text-sm text-slate-400">
                    {download.requirements.map((req) => (
                      <li key={req} className="flex items-center gap-2">
                        <Check aria-hidden className="size-4 text-blue-400" />
                        {req}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-center text-xs text-slate-500">{download.privacyNote}</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
