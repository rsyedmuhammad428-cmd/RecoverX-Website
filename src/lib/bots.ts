/**
 * User-agent patterns for crawlers, command-line clients, headless browsers and
 * uptime monitors. Matching rows are stored with isBot = true and excluded from
 * every statistic and export.
 */
export const BOT_PATTERNS: readonly RegExp[] = [
  /bot\b/i,
  /bot[/-]/i,
  /crawl/i,
  /spider/i,
  /slurp/i,
  /bingpreview/i,
  /facebookexternalhit/i,
  /embedly/i,
  /preview/i,
  /\bcurl\//i,
  /\bwget\//i,
  /python-requests/i,
  /python-urllib/i,
  /aiohttp/i,
  /httpx/i,
  /go-http-client/i,
  /okhttp/i,
  /java\//i,
  /libwww-perl/i,
  /node-fetch/i,
  /axios\//i,
  /undici/i,
  /postmanruntime/i,
  /insomnia/i,
  /headlesschrome/i,
  /phantomjs/i,
  /puppeteer/i,
  /playwright/i,
  /selenium/i,
  /lighthouse/i,
  /pingdom/i,
  /uptimerobot/i,
  /statuscake/i,
  /site24x7/i,
  /newrelic/i,
  /datadog/i,
  /monitor/i,
  /checkly/i,
  /vercel-(screenshot|favicon)/i,
];

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || userAgent.trim() === "") return true;
  return BOT_PATTERNS.some((pattern) => pattern.test(userAgent));
}
