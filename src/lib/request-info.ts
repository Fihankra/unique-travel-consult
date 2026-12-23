// Who is making a request: IP, location (from Vercel's headers) and browser details.
type HeaderBag = { get(name: string): string | null };

export function clientIp(h: HeaderBag): string | null {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || null;
}

export function clientLocation(h: HeaderBag) {
  const city = h.get("x-vercel-ip-city");
  let decoded: string | null = null;
  try {
    decoded = city ? decodeURIComponent(city) : null;
  } catch {
    decoded = city;
  }
  return { country: h.get("x-vercel-ip-country") || null, city: decoded };
}

// Search engines, link previews and automated browsers: not counted as visitors.
const CRAWLER = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|headless|phantomjs|pingdom|uptime|monitor/i;

export function parseUserAgent(ua: string) {
  const isCrawler = !ua || CRAWLER.test(ua);
  const device = /ipad|tablet|(android(?!.*mobile))/i.test(ua) ? "tablet" : /mobi|iphone|android/i.test(ua) ? "mobile" : "desktop";
  const browser = /edg\//i.test(ua)
    ? "Edge"
    : /opr\/|opera/i.test(ua)
      ? "Opera"
      : /samsungbrowser/i.test(ua)
        ? "Samsung Internet"
        : /firefox|fxios/i.test(ua)
          ? "Firefox"
          : /chrome|crios/i.test(ua)
            ? "Chrome"
            : /safari/i.test(ua)
              ? "Safari"
              : "Other";
  const os = /windows/i.test(ua)
    ? "Windows"
    : /iphone|ipad|ipod/i.test(ua)
      ? "iOS"
      : /android/i.test(ua)
        ? "Android"
        : /mac os x|macintosh/i.test(ua)
          ? "macOS"
          : /linux/i.test(ua)
            ? "Linux"
            : "Other";
  return { isCrawler, device, browser, os };
}
