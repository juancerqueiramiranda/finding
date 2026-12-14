"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LEAD_STATUSES, type Lead } from "@/db/schema";
import { LeadCard, STATUS_LABEL } from "./LeadCard";
import { SearchBar, type SearchSubmit } from "./SearchBar";

const LeadMap = dynamic(() => import("./LeadMap"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-pedra">Carregando mapa…</div>,
});

type Props = { leads: Lead[]; hasKey: boolean; used: number; limit: number };

const select = "rounded-lg border border-brisa bg-white px-2.5 py-2 text-sm";

export function LeadsView({ leads, hasKey, used, limit }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tab, setTab] = useState<"lista" | "mapa">("lista");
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
  const hasDemo = leads.some((l) => l.isDemo);
  const stats = [
    { label: "leads na lista", value: leads.length },
    { label: "com prioridade alta", value: leads.filter((l) => l.band === "alta").length },
    { label: "já contatados", value: leads.filter((l) => l.status !== "novo").length },
    { label: "fechados", value: leads.filter((l) => l.status === "fechado").length },
  ];

  async function search(s: SearchSubmit) {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(s),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage({ text: data.error ?? "A busca falhou.", error: true });
      return;
    }
    const novos = data.created === 1 ? "1 negócio novo" : `${data.created} negócios novos`;
    setMessage({
      text: `${novos}${data.existing ? `, ${data.existing} já estavam na lista` : ""}.${
        data.demo ? " São dados de exemplo, porque a chave do Google ainda não foi configurada." : ""
      }`,
    });
    router.refresh();
  }

  function selectLead(id: number) {
    setSelectedId(id);
    setTab("lista");
    requestAnimationFrame(() => document.getElementById(`lead-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  return (
    <div className="grid lg:h-[calc(100vh-64px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex min-h-0 flex-col lg:overflow-y-auto">
        <section className="bg-tinta px-4 pt-6 pb-5 text-white sm:px-6">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Quem precisa de um site hoje?</h1>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-white/8 px-3 py-2">
                <dt className="text-xs text-white/70">{s.label}</dt>
                <dd className="font-display text-2xl font-bold">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="space-y-3 border-b border-brisa bg-white px-4 py-5 sm:px-6">
          <SearchBar onSubmit={search} busy={busy} />
          {message && (
            <p role="status" className={`text-sm ${message.error ? "font-bold text-alerta" : "text-tinta"}`}>
              {message.text}
            </p>
          )}
          <p className="text-xs text-pedra">
            {hasKey
              ? `Buscas no Google este mês: ${used} de ${limit}.`
              : "Modo de exemplo: a chave do Google ainda não está configurada, então as buscas geram negócios fictícios."}
          </p>
        </section>

        {hasDemo && (
          <p className="bg-lente px-4 py-2 text-sm font-bold sm:px-6">
            Você está vendo dados de exemplo. Eles somem na primeira busca real.
          </p>
        )}

        <section aria-label="Filtros" className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Filtrar por nome ou bairro"
            aria-label="Filtrar por nome ou bairro"
            className={`${select} min-w-40 flex-1`}
          />
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={select}>
            <option value="">Todos os status</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <select aria-label="Prioridade" value={band} onChange={(e) => setBand(e.target.value)} className={select}>
            <option value="">Toda prioridade</option>
            <option value="alta">Alta</option>
            <option value="media">Média</option>
            <option value="baixa">Baixa</option>
          </select>
          {segments.length > 1 && (
            <select aria-label="Segmento" value={segment} onChange={(e) => setSegment(e.target.value)} className={select}>
              <option value="">Todos os segmentos</option>
              {segments.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
        </section>

        <div className="flex gap-1 px-4 pb-3 lg:hidden" role="tablist">
          {(["lista", "mapa"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`flex-1 rounded-md py-2 text-sm font-bold ${tab === t ? "bg-tinta text-white" : "bg-brisa"}`}
            >
              {t === "lista" ? `Lista (${shown.length})` : "Mapa"}
            </button>
          ))}
        </div>

        <div className={`space-y-4 px-4 pb-10 sm:px-6 ${tab === "mapa" ? "hidden lg:block" : ""}`}>
          {leads.length === 0 ? (
            <p className="py-10 text-center text-pedra">
              Nenhum lead ainda. Escolha um segmento e uma área lá em cima e clique em Buscar negócios.
            </p>
          ) : shown.length === 0 ? (
            <p className="py-10 text-center text-pedra">Nenhum lead com esses filtros.</p>
          ) : (
            <>
              <p className="text-sm text-pedra">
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

      <div className={`h-[70vh] lg:sticky lg:top-0 lg:h-full ${tab === "lista" ? "hidden lg:block" : ""}`}>
        <LeadMap leads={shown} selectedId={selectedId} onSelect={selectLead} />
      </div>
    </div>
  );
}
