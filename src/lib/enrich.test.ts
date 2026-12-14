import { describe, expect, it } from "vitest";
import { checkSite, extractContacts } from "./enrich";

const HTML = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
</head><body>
<a href="mailto:Contato@Oficina.com.br?subject=Oi">Fale conosco</a>
<p>Vendas: vendas@oficina.com.br ou contato@oficina.com.br</p>
<img src="/img/logo@2x.png" alt="">
<a href="https://instagram.com/p/abc123/">post</a>
<a href="https://www.instagram.com/oficinadoze/?hl=pt">Instagram</a>
<a href="https://www.facebook.com/oficinadoze">Facebook</a>
</body></html>`;

describe("extractContacts", () => {
  it("acha e-mails reais, sem duplicar e em minúsculas", () => {
    expect(extractContacts(HTML).emails).toEqual(["contato@oficina.com.br", "vendas@oficina.com.br"]);
  });
  it("ignora nomes de arquivo que parecem e-mail", () => {
    expect(extractContacts(HTML).emails).not.toContain("logo@2x.png");
  });
  it("pega só o perfil do Instagram, não links de post", () => {
    expect(extractContacts(HTML).instagram).toBe("https://www.instagram.com/oficinadoze");
  });
  it("pega o Facebook e detecta a meta viewport", () => {
    const c = extractContacts(HTML);
    expect(c.facebook).toBe("https://www.facebook.com/oficinadoze");
    expect(c.hasViewport).toBe(true);
  });
  it("sem nada encontrado devolve vazio", () => {
    expect(extractContacts("<html><body>oi</body></html>")).toEqual({
      emails: [],
      instagram: null,
      facebook: null,
      hasViewport: false,
    });
  });
});

function fakeFetch(opts: { status?: number; body?: string; type?: string; url?: string; reject?: boolean }) {
  return (async () => {
    if (opts.reject) throw new Error("timeout");
    return {
      ok: (opts.status ?? 200) < 400,
      status: opts.status ?? 200,
      url: opts.url ?? "https://oficina.com.br/",
      headers: new Headers({ "content-type": opts.type ?? "text/html; charset=utf-8" }),
      text: async () => opts.body ?? "",
    } as unknown as Response;
  }) as typeof fetch;
}

describe("checkSite", () => {
  it("site que responde com viewport é ok", async () => {
    const r = await checkSite("https://oficina.com.br", fakeFetch({ body: HTML }));
    expect(r.siteStatus).toBe("ok");
    expect(r.https).toBe(true);
    expect(r.instagram).toBe("https://www.instagram.com/oficinadoze");
  });
  it("site sem viewport é nao_mobile", async () => {
    const r = await checkSite("https://oficina.com.br", fakeFetch({ body: "<html><body>x</body></html>" }));
    expect(r.siteStatus).toBe("nao_mobile");
  });
  it("erro 500 é quebrado", async () => {
    expect((await checkSite("https://oficina.com.br", fakeFetch({ status: 500 }))).siteStatus).toBe("quebrado");
  });
  it("timeout ou falha de rede é quebrado", async () => {
    expect((await checkSite("https://oficina.com.br", fakeFetch({ reject: true }))).siteStatus).toBe("quebrado");
  });
  it("resposta que não é HTML é quebrado", async () => {
    const r = await checkSite("https://oficina.com.br", fakeFetch({ type: "application/pdf", body: "%PDF" }));
    expect(r.siteStatus).toBe("quebrado");
  });
  it("URL final em http marca https como false", async () => {
    const r = await checkSite("http://oficina.com.br", fakeFetch({ body: HTML, url: "http://oficina.com.br/" }));
    expect(r.https).toBe(false);
  });
  it("URL que não é http(s) é quebrado sem chamar a rede", async () => {
    let called = false;
    const f = (async () => {
      called = true;
      throw new Error();
    }) as typeof fetch;
    expect((await checkSite("ftp://x", f)).siteStatus).toBe("quebrado");
    expect(called).toBe(false);
  });
});
