"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LEAD_STATUSES, type Lead } from "@/db/schema";
import { LeadCard, STATUS_LABEL } from "./LeadCard";
import { PinIcon, SearchIcon } from "./icons";
import { SearchBar, type SearchSubmit } from "./SearchBar";
import { bboxFromNominatim, buildOverpassQuery, fetchOverpass, geocodeUrl } from "@/lib/osm";
import { resolveSegments } from "@/lib/segments";

const LeadMap = dynamic(() => import("./LeadMap"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center bg-brisa text-pedra">Carregando mapa…</div>,
});

type Props = { leads: Lead[]; hasKey: boolean; used: number; limit: number };

const chipSelect =
  "shrink-0 appearance-none rounded-full border border-brisa bg-white py-2 pr-8 pl-3.5 text-sm font-bold text-tinta bg-[length:12px] bg-[right_12px_center] bg-no-repeat";
const chevron =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%235b6b7f' stroke-width='2' fill='none'/%3E%3C/svg%3E\")";

export function LeadsView({ leads, hasKey, used, limit }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tab, setTab] = useState<"lista" | "mapa">("lista");
  const [searchOpen, setSearchOpen] = useState(leads.length === 0);
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const [status, setStatus] = useState("");
  const [band, setBand] = useState("");
  const [segment, setSegment] = useState("");
  const [text, setText] = useState("");

  const segments = useMemo(() => [...new Set(leads.map((l) => l.segment))].sort(), [leads]);
  const shown = useMemo(() => {
    const q = text.trim().toLowerCase();
    return leads.filter(
      (l) =>
        (!status || l.status === status) &&
        (!band || l.band === band) &&
        (!segment || l.segment === segment) &&
        (!q || `${l.name} ${l.neighborhood ?? ""} ${l.city ?? ""}`.toLowerCase().includes(q)),
    );
  }, [leads, status, band, segment, text]);
  const stats = [
    { label: "leads", value: leads.length },
    { label: "prioridade alta", value: leads.filter((l) => l.band === "alta").length },
    { label: "contatados", value: leads.filter((l) => l.status !== "novo").length },
    { label: "fechados", value: leads.filter((l) => l.status === "fechado").length },
  ];

  /** Sem chave do Google, a busca sai do próprio aparelho direto para o OpenStreetMap: os
   * servidores dele costumam barrar pedidos vindos da nuvem (Vercel), mas não de um celular. */
  async function searchFromBrowser(s: SearchSubmit): Promise<Response> {
    setMessage({ text: "Procurando a área no mapa…" });
    const geo = await fetch(geocodeUrl(s.area));
    const bbox = bboxFromNominatim(geo.ok ? await geo.json() : null);
    setMessage({ text: "Buscando os negócios no OpenStreetMap…" });
    const elements = await fetchOverpass(buildOverpassQuery(resolveSegments(s.segments), bbox));
    setMessage({ text: "Salvando os negócios encontrados…" });
    return fetch("/api/import-osm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...s, elements }),
    });
  }

  async function search(s: SearchSubmit) {
    setBusy(true);
    setMessage(null);
    let res: Response | null = null;
    if (!hasKey) {
      try {
        res = await searchFromBrowser(s);
      } catch (e) {
        const msg = (e as Error).message;
        if (msg.startsWith("Não encontrei")) {
          setBusy(false);
          setMessage({ text: msg, error: true });
          return;
        }
        // Se o aparelho não conseguiu, tenta pelo servidor (que testa outros caminhos).
        setMessage({ text: "Tentando por outro caminho…" });
      }
    }
    if (!res) {
      res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
    }
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage({ text: data.error ?? "A busca falhou.", error: true });
      return;
    }
    const novos = data.created === 1 ? "1 negócio novo" : `${data.created} negócios novos`;
    const ramos = data.segments > 1 ? ` em ${data.segments} ramos` : "";
    setMessage({
      text: `${novos}${ramos}${data.existing ? `, ${data.existing} já estavam na lista` : ""}.${
        data.quotaReached ? " A cota do mês acabou no meio da busca, então alguns ramos ficaram de fora." : ""
      }${data.source === "osm" && data.created + data.existing === 0 ? " O OpenStreetMap não tem negócios desses ramos cadastrados nessa área. Tente uma área maior ou outros ramos." : ""}`,
      error: Boolean(data.quotaReached),
    });
    if (data.created > 0) setSearchOpen(false);
    router.refresh();
  }

  function selectLead(id: number) {
    setSelectedId(id);
    setTab("lista");
    requestAnimationFrame(() => document.getElementById(`lead-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  const filtered = Boolean(status || band || segment || text);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:h-[calc(100dvh-64px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex min-h-0 flex-col lg:overflow-y-auto">
        <section className="bg-tinta px-4 pt-5 pb-5 text-white sm:px-6 sm:pt-6">
          <h1 className="font-display text-[1.65rem] leading-tight font-bold tracking-tight sm:text-4xl">
            Quem precisa de um site hoje?
          </h1>
          <dl className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-2">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-white/8 px-2 py-2 sm:px-3">
                <dd className="font-display text-xl font-bold sm:text-2xl">{s.value}</dd>
                <dt className="text-[11px] leading-tight text-white/70 sm:text-xs">{s.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-b border-brisa bg-white px-4 py-4 sm:px-6 sm:py-5">
          {searchOpen ? (
            <>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Nova busca</h2>
                {leads.length > 0 && (
                  <button onClick={() => setSearchOpen(false)} className="text-sm font-bold text-pedra hover:text-tinta">
                    Fechar
                  </button>
                )}
              </div>
              <SearchBar onSubmit={search} busy={busy} hasKey={hasKey} />
            </>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              className="flex w-full items-center gap-3 rounded-xl border-2 border-brisa bg-white px-4 py-3 text-left text-pedra transition-colors hover:border-mar"
            >
              <SearchIcon className="h-5 w-5 text-mar" />
              <span className="font-display text-lg">Nova busca de negócios</span>
            </button>
          )}
          {message && (
            <p role="status" className={`mt-3 text-sm ${message.error ? "font-bold text-alerta" : "text-tinta"}`}>
              {message.text}
            </p>
          )}
          <p className="mt-2 text-xs text-pedra">
            {hasKey
              ? `Buscas no Google este mês: ${used} de ${limit}.`
              : "Buscando no OpenStreetMap (grátis). Com a chave do Google configurada, as buscas passam a usar o Google, que tem mais negócios cadastrados."}
          </p>
        </section>

        <section aria-label="Filtros" className="sticky top-[60px] z-[600] bg-papel/95 py-3 backdrop-blur lg:static lg:bg-transparent">
          <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:px-6 lg:flex-wrap lg:overflow-visible">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Filtrar por nome ou bairro"
              aria-label="Filtrar por nome ou bairro"
              className="w-48 shrink-0 rounded-full border border-brisa bg-white px-4 py-2 text-sm lg:flex-1"
            />
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={chipSelect} style={{ backgroundImage: chevron }}>
              <option value="">Status</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <select aria-label="Prioridade" value={band} onChange={(e) => setBand(e.target.value)} className={chipSelect} style={{ backgroundImage: chevron }}>
              <option value="">Prioridade</option>
              <option value="alta">Alta</option>
              <option value="media">Média</option>
              <option value="baixa">Baixa</option>
            </select>
            {segments.length > 1 && (
              <select aria-label="Ramo" value={segment} onChange={(e) => setSegment(e.target.value)} className={chipSelect} style={{ backgroundImage: chevron }}>
                <option value="">Ramo</option>
                {segments.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
            {filtered && (
              <button
                onClick={() => {
                  setStatus("");
                  setBand("");
                  setSegment("");
                  setText("");
                }}
                className="shrink-0 rounded-full px-3 py-2 text-sm font-bold text-mar"
              >
                Limpar
              </button>
            )}
          </div>
        </section>

        <div className="space-y-3 px-3 pb-28 sm:space-y-4 sm:px-6 lg:pb-10">
          {leads.length === 0 ? (
            <p className="py-10 text-center text-pedra">Nenhum lead ainda. Faça uma busca lá em cima para começar.</p>
          ) : shown.length === 0 ? (
            <p className="py-10 text-center text-pedra">Nenhum lead com esses filtros.</p>
          ) : (
            <>
              <p className="px-1 text-sm text-pedra">
                {shown.length} {shown.length === 1 ? "lead" : "leads"}, do mais promissor para o menos.
              </p>
              {shown.map((l) => (
                <LeadCard
                  key={`${l.id}-${l.updatedAt.toString()}`}
                  lead={l}
                  selected={l.id === selectedId}
                  onSelect={() => setSelectedId(l.id)}
                  onChanged={() => router.refresh()}
                />
              ))}
            </>
          )}
        </div>
      </div>

      {/* No computador o mapa fica fixo ao lado; no celular só é montado quando a aba Mapa abre,
          já com o tamanho da tela, para o Leaflet nunca nascer escondido. */}
      {(isDesktop || tab === "mapa") && (
        <div className="fixed inset-x-0 top-[60px] bottom-0 z-[800] lg:sticky lg:top-0 lg:z-auto lg:h-full">
          <LeadMap leads={shown} selectedId={selectedId} onSelect={selectLead} />
        </div>
      )}

      <nav
        aria-label="Ver como"
        className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[900] flex -translate-x-1/2 gap-1 rounded-full bg-tinta p-1.5 shadow-[0_8px_24px_rgba(19,41,75,.35)] lg:hidden"
      >
        {(["lista", "mapa"] as const).map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className={`flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors ${
              tab === t ? "bg-lente text-tinta" : "text-white/85"
            }`}
          >
            {t === "lista" ? (
              `Lista (${shown.length})`
            ) : (
              <>
                <PinIcon className="h-4 w-4" /> Mapa
              </>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
