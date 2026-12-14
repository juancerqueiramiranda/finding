import { describe, expect, it } from "vitest";
import { buildContactLinks } from "./links";

const base = {
  phone: "(71) 99876-5432",
  emails: ["contato@oficina.com.br"],
  instagram: "https://www.instagram.com/oficinadoze",
  website: "https://oficina.com.br",
  googleMapsUri: "https://maps.google.com/?cid=123",
  lat: -12.94,
  lng: -38.36,
  placeId: "ChIJabc",
};

describe("buildContactLinks", () => {
  it("lead completo gera os 7 botões na ordem", () => {
    const links = buildContactLinks(base);
    expect(links.map((l) => l.kind)).toEqual(["whatsapp", "ligar", "email", "instagram", "site", "maps", "rota"]);
    expect(links[0].href).toBe("https://wa.me/5571998765432");
    expect(links[2].href).toBe("mailto:contato@oficina.com.br");
    expect(links[6].href).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=-12.94,-38.36&destination_place_id=ChIJabc",
    );
  });
  it("telefone fixo não tem WhatsApp, mas tem ligar", () => {
    const kinds = buildContactLinks({ ...base, phone: "(71) 3333-4444" }).map((l) => l.kind);
    expect(kinds).not.toContain("whatsapp");
    expect(kinds).toContain("ligar");
  });
  it("sem site, e-mail e Instagram sobram ligar, maps e rota", () => {
    const kinds = buildContactLinks({ ...base, emails: [], instagram: null, website: null }).map((l) => l.kind);
    expect(kinds).toEqual(["whatsapp", "ligar", "maps", "rota"]);
  });
  it("ignora links que não são http(s)", () => {
    const kinds = buildContactLinks({
      ...base,
      website: "javascript:alert(1)",
      instagram: "javascript:x",
      googleMapsUri: "data:text/html,x",
    }).map((l) => l.kind);
    expect(kinds).toEqual(["whatsapp", "ligar", "email", "rota"]);
  });
  it("sem coordenadas não há rota", () => {
    expect(buildContactLinks({ ...base, lat: null, lng: null }).map((l) => l.kind)).not.toContain("rota");
  });
});
