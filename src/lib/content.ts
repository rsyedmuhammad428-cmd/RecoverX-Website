/**
 * All public website copy. Edit text here; components only render it.
 * Every statement must be a confirmed fact about RecoverX.
 */

export type FeatureStatus = "available" | "coming-soon";

export interface Feature {
  title: string;
  description: string;
  status: FeatureStatus;
}

export interface Step {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const brand = {
  name: "RecoverX",
  poweredBy: "Powered by RazaZaidi.AI",
  tagline: "Your Data. Another Chance.",
  metaDescription:
    "RecoverX is a free Windows data recovery desktop application. It scans NTFS, FAT32 and exFAT drives read-only and works offline.",
} as const;

export const hero = {
  eyebrow: "Windows data recovery",
  title: "RecoverX",
  tagline: brand.tagline,
  description:
    "A free desktop application for Windows that helps you find and recover deleted files. It scans your drive read-only and works completely offline.",
  downloadLabel: "Download free",
  downloadSubLabel: "for Windows",
  screenshot: {
    src: "/images/drive-scan.png",
    alt: "The RecoverX Drive Scan screen listing detected drives with Quick Scan and Deep Scan buttons",
    width: 1920,
    height: 1080,
  },
} as const;

export const features: { heading: string; intro: string; items: Feature[] } = {
  heading: "Everything you need to get files back",
  intro: "RecoverX gives you the tools to scan, find and recover deleted files on Windows.",
  items: [
    {
      title: "Quick Scan",
      description: "A fast scan of NTFS drives.",
      status: "available",
    },
    {
      title: "Deep Scan",
      description: "A more thorough scan of the drive when a quick scan is not enough.",
      status: "available",
    },
    {
      title: "File preview",
      description: "Preview files before you recover them, so you only restore what you need.",
      status: "available",
    },
    {
      title: "Search and filters",
      description: "Search and filter the scan results to find the right files quickly.",
      status: "available",
    },
    {
      title: "Scan history",
      description: "Look back at your previous scans.",
      status: "available",
    },
    {
      title: "Choose where to save",
      description: "Pick the destination folder for every recovery.",
      status: "available",
    },
  ],
};

export const howItWorks: { heading: string; steps: Step[] } = {
  heading: "How it works",
  steps: [
    {
      title: "Scan",
      description: "Choose a drive and run a Quick Scan or a Deep Scan.",
    },
    {
      title: "Preview",
      description: "Browse, search and filter the results, and preview files before recovering.",
    },
    {
      title: "Recover",
      description: "Choose where to save, and RecoverX restores the files you selected.",
    },
  ],
};

export const fileSystems = {
  heading: "Supported file systems",
  intro: "RecoverX works with the file systems used by Windows drives, USB sticks and memory cards.",
  items: ["NTFS", "FAT32", "exFAT"],
} as const;

export const safety = {
  heading: "Built to keep your data safe",
  items: [
    {
      title: "Read-only scanning",
      description:
        "RecoverX scans the source drive read-only. It does not write to the drive you are recovering from.",
    },
    {
      title: "Works offline",
      description:
        "RecoverX runs entirely on your computer. No internet connection is needed and your files never leave your PC.",
    },
  ],
} as const;

export const faq: { heading: string; items: FaqItem[] } = {
  heading: "Frequently asked questions",
  items: [
    {
      question: "Is RecoverX free?",
      answer: "Yes. RecoverX is free to download.",
    },
    {
      question: "Can RecoverX recover every deleted file?",
      answer:
        "No recovery tool can guarantee that. Whether a file can be recovered depends on whether its data has already been overwritten. For the best chance, stop using the drive as soon as you notice the loss, and save recovered files to a different drive.",
    },
    {
      question: "Will RecoverX change anything on my drive?",
      answer:
        "No. RecoverX scans the source drive read-only, so it does not write to the drive you are recovering from.",
    },
    {
      question: "Do I need an internet connection?",
      answer: "No. RecoverX works offline.",
    },
    {
      question: "Which versions of Windows does RecoverX support?",
      answer: "RecoverX is designed for Windows 7 SP1, 10 and 11.",
    },
    {
      question: "Which file systems are supported?",
      answer: "NTFS, FAT32 and exFAT.",
    },
    {
      question: "Why does Windows show a SmartScreen warning?",
      answer:
        "The installer is not code-signed yet, so Windows SmartScreen may show a warning when you run it. You can verify the file with the SHA-256 checksum shown on this page, then choose More info and Run anyway.",
    },
  ],
};

export const download = {
  heading: "Download RecoverX",
  intro: "Free for Windows. Get your data another chance.",
  buttonLabel: "Download free",
  versionLabel: "Version",
  releaseDateLabel: "Released",
  checksumLabel: "SHA-256 checksum",
  checksumHelp: "To verify the file, run this in PowerShell and compare the result:",
  // The release assets are named RecoverX-Setup-<version>.exe, which is the name the browser saves.
  checksumCommand: (version: string) => `Get-FileHash .\\RecoverX-Setup-${version}.exe -Algorithm SHA256`,
  smartScreenNote:
    "The installer is not code-signed yet, so Windows SmartScreen may show a warning. Choose More info, then Run anyway.",
  privacyNote:
    "We count downloads and store a hashed IP, country and browser type. No raw IP addresses are stored.",
  requirementsHeading: "System requirements",
  requirements: ["Designed for Windows 7 SP1, 10 and 11", "NTFS, FAT32 or exFAT drive to scan"],
} as const;

export const footer = {
  copyright: "RecoverX",
  poweredBy: brand.poweredBy,
  adminLabel: "Admin",
  links: [
    { label: "Features", href: "/#features" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "FAQ", href: "/#faq" },
    { label: "Download", href: "/#download" },
  ],
} as const;

export const nav = {
  links: footer.links.slice(0, 3),
  downloadLabel: "Download",
} as const;
