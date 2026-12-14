import { telUrl, whatsappUrl } from "./phone";

export type ContactKind = "whatsapp" | "ligar" | "email" | "instagram" | "site" | "maps" | "rota";
export type ContactLink = { kind: ContactKind; label: string; href: string };

export type ContactSource = {
  phone: string | null;
  emails: string[];
  instagram: string | null;
  website: string | null;
  googleMapsUri: string | null;
  lat: number | null;
  lng: number | null;
  placeId: string;
};

function safeHttp(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Botões de contato do cartão, na ordem em que aparecem. Só entra o que foi encontrado. */
export function buildContactLinks(s: ContactSource): ContactLink[] {
  const links: ContactLink[] = [];
  const wa = whatsappUrl(s.phone);
  if (wa) links.push({ kind: "whatsapp", label: "WhatsApp", href: wa });
  const tel = telUrl(s.phone);
  if (tel) links.push({ kind: "ligar", label: "Ligar", href: tel });
  const email = s.emails[0];
  if (email) links.push({ kind: "email", label: "E-mail", href: `mailto:${email}` });
  const ig = safeHttp(s.instagram);
  if (ig) links.push({ kind: "instagram", label: "Instagram", href: ig });
  const site = safeHttp(s.website);
  if (site) links.push({ kind: "site", label: "Site", href: site });
  const maps = safeHttp(s.googleMapsUri);
  if (maps) links.push({ kind: "maps", label: "Abrir no Maps", href: maps });
  if (s.lat !== null && s.lng !== null) {
    const params = new URLSearchParams({ api: "1", destination: `${s.lat},${s.lng}`, destination_place_id: s.placeId });
    links.push({
      kind: "rota",
      label: "Como chegar",
      href: `https://www.google.com/maps/dir/?${params.toString().replace("%2C", ",")}`,
    });
  }
  return links;
}
