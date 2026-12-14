import type { SiteStatus } from "./priority";

export type Contacts = {
  emails: string[];
  instagram: string | null;
  facebook: string | null;
  hasViewport: boolean;
};

export type SiteCheck = {
  siteStatus: SiteStatus;
  https: boolean | null;
  emails: string[];
  instagram: string | null;
  facebook: string | null;
};

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi;
const FILE_EXT = /\.(png|jpe?g|gif|svg|webp|avif|ico|css|js|mjs|json|woff2?|ttf|mp4)$/i;
const IGNORED_DOMAINS = /(^|\.)(example\.com|sentry\.io|sentry-next\.wixpress\.com|wixpress\.com|domain\.com|email\.com)$/i;

const IG_RESERVED = new Set(["p", "reel", "reels", "stories", "explore", "tv", "accounts", "share", "about", "developer", "legal"]);
const FB_RESERVED = new Set(["sharer", "sharer.php", "share", "tr", "plugins", "dialog", "login", "watch", "groups", "events", "photo", "photo.php", "story.php"]);

function decodeEntities(s: string): string {
  return s.replace(/&#64;|&commat;/gi, "@").replace(/&amp;/gi, "&").replace(/&#46;/g, ".");
}

function findProfile(html: string, host: RegExp, reserved: Set<string>, base: string): string | null {
  const re = new RegExp(`https?://(?:www\\.|m\\.)?${host.source}/([A-Za-z0-9_.\\-]+)`, "gi");
  for (const m of html.matchAll(re)) {
    const handle = m[1].replace(/\.+$/, "");
    if (!handle || reserved.has(handle.toLowerCase())) continue;
    return `${base}/${handle}`;
  }
  return null;
}

/** Lê o HTML da página inicial de um negócio e tira dele os contatos que estiverem lá. */
export function extractContacts(rawHtml: string): Contacts {
  const html = decodeEntities(rawHtml);
  const emails: string[] = [];
  for (const m of html.matchAll(EMAIL_RE)) {
    const email = m[0].toLowerCase().replace(/\.+$/, "");
    const domain = email.split("@")[1];
    if (FILE_EXT.test(email) || IGNORED_DOMAINS.test(domain)) continue;
    if (!emails.includes(email)) emails.push(email);
  }
  return {
    emails,
    instagram: findProfile(html, /instagram\.com/, IG_RESERVED, "https://www.instagram.com"),
    facebook: findProfile(html, /facebook\.com/, FB_RESERVED, "https://www.facebook.com"),
    hasViewport: /<meta[^>]+name=["']?viewport["']?/i.test(html),
  };
}

const BROKEN: SiteCheck = { siteStatus: "quebrado", https: null, emails: [], instagram: null, facebook: null };

/** Visita o site (até 8 s) e diz se ele funciona, se é mobile e quais contatos tem. */
export async function checkSite(url: string, fetchImpl: typeof fetch = fetch): Promise<SiteCheck> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return BROKEN;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return BROKEN;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetchImpl(parsed.toString(), {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
      },
    });
    const finalUrl = res.url || parsed.toString();
    const https = finalUrl.startsWith("https:");
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.includes("html")) return { ...BROKEN, https };
    const html = (await res.text()).slice(0, 2_000_000);
    const c = extractContacts(html);
    return {
      siteStatus: c.hasViewport ? "ok" : "nao_mobile",
      https,
      emails: c.emails.slice(0, 5),
      instagram: c.instagram,
      facebook: c.facebook,
    };
  } catch {
    return BROKEN;
  } finally {
    clearTimeout(timer);
  }
}
