/** Short "Browser · OS" label for the admin table. */
export function describeUserAgent(ua: string | null): string {
  if (!ua) return "Unknown";
  const browser =
    (/Edg\//.test(ua) && "Edge") ||
    (/OPR\/|Opera/.test(ua) && "Opera") ||
    (/Firefox\//.test(ua) && "Firefox") ||
    (/Chrome\//.test(ua) && "Chrome") ||
    (/Safari\//.test(ua) && "Safari") ||
    "Other";
  const os =
    (/Windows NT 10/.test(ua) && "Windows 10/11") ||
    (/Windows NT 6\.1/.test(ua) && "Windows 7") ||
    (/Windows/.test(ua) && "Windows") ||
    (/Android/.test(ua) && "Android") ||
    (/iPhone|iPad/.test(ua) && "iOS") ||
    (/Mac OS X/.test(ua) && "macOS") ||
    (/Linux/.test(ua) && "Linux") ||
    "Other";
  return `${browser} · ${os}`;
}

export function referrerHost(referrer: string | null): string {
  if (!referrer) return "Direct";
  try {
    return new URL(referrer).host || "Direct";
  } catch {
    return "Other";
  }
}
