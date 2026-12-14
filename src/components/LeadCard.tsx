"use client";

import { useState } from "react";
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/db/schema";
import { buildContactLinks, type ContactKind } from "@/lib/links";
import { BAND_LABEL, type Band } from "@/lib/priority";

export const STATUS_LABEL: Record<LeadStatus, string> = {
  novo: "Novo",
  contatado: "Contatado",
  respondeu: "Respondeu",
  proposta: "Proposta enviada",
  fechado: "Fechado",
  perdido: "Perdido",
};

const SITE_LABEL: Record<string, string> = {
  pendente: "Site ainda não analisado",
  sem_site: "Sem site",
  quebrado: "Site fora do ar",
  nao_mobile: "Site não funciona no celular",
  ok: "Tem site funcionando",
};

const BAND_BORDER: Record<Band, string> = {
  alta: "border-l-lente",
  media: "border-l-mar",
  baixa: "border-l-brisa",
};

const BUTTON_STYLE: Partial<Record<ContactKind, string>> = {
  whatsapp: "bg-[#1c7c54] text-white hover:bg-[#145c3e]",
};

export function LeadCard({
  lead,
  selected,
  onSelect,
  onChanged,
}: {
  lead: Lead;
  selected: boolean;
  onSelect: () => void;
  onChanged: () => void;
}) {
  const [status, setStatus] = useState(lead.status as LeadStatus);
  const [notes, setNotes] = useState(lead.notes);
  const [saved, setSaved] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const band = lead.band as Band;
  const links = buildContactLinks(lead);

  async function save(patch: { status?: LeadStatus; notes?: string }) {
    const res = await fetch(`/api/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    setSaved(res.ok ? "Salvo" : "Não salvou. Tente de novo.");
    setTimeout(() => setSaved(null), 2000);
  }

  async function analyze() {
    setAnalyzing(true);
    await fetch("/api/enrich", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: lead.id }),
    });
    setAnalyzing(false);
    onChanged();
  }

  return (
    <article
      id={`lead-${lead.id}`}
      className={`border-l-[6px] bg-white px-4 py-4 sm:px-5 ${BAND_BORDER[band]} ${selected ? "ring-2 ring-mar" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-display text-xl font-bold leading-snug">
          <button onClick={onSelect} className="text-left hover:underline">
            <span className={band === "alta" ? "grifo" : ""}>{lead.name}</span>
          </button>
        </h2>
        <span className="shrink-0 text-sm text-pedra">
          Prioridade <strong className="text-tinta">{BAND_LABEL[band]}</strong> ({lead.score})
        </span>
      </div>

      <p className="mt-1 text-sm text-pedra">
        {[lead.primaryType, lead.neighborhood, lead.city].filter(Boolean).join(", ")}
        {lead.rating !== null && (
          <>
            {" "}
            · <span aria-label={`nota ${lead.rating}`}>★ {lead.rating.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> ({lead.ratingCount ?? 0}{" "}
            avaliações)
          </>
        )}
      </p>

      <p className={`mt-2 text-sm font-bold ${lead.siteStatus === "ok" ? "text-pedra" : "text-alerta"}`}>
        {SITE_LABEL[lead.siteStatus] ?? lead.siteStatus}
        {lead.siteStatus === "pendente" && (
          <button onClick={analyze} disabled={analyzing} className="ml-2 font-normal text-mar underline">
            {analyzing ? "analisando…" : "analisar agora"}
          </button>
        )}
      </p>

      {lead.address && <p className="mt-1 text-sm">📍 {lead.address}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {links.map((l) => (
          <a
            key={l.kind}
            href={l.href}
            target={l.href.startsWith("http") ? "_blank" : undefined}
            rel="noopener noreferrer"
            className={`rounded-md px-3 py-1.5 text-sm font-bold ${BUTTON_STYLE[l.kind] ?? "bg-brisa text-tinta hover:bg-[#c9d7e2]"}`}
          >
            {l.label}
          </a>
        ))}
        {links.length === 0 && <span className="text-sm text-pedra">Nenhum contato encontrado.</span>}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[180px_1fr]">
        <label className="text-sm">
          <span className="sr-only">Status</span>
          <select
            value={status}
            onChange={(e) => {
              const s = e.target.value as LeadStatus;
              setStatus(s);
              save({ status: s });
            }}
            className="w-full rounded-md border border-brisa bg-papel px-2 py-1.5"
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Anotações</span>
          <textarea
            value={notes}
            rows={1}
            placeholder="Anotações (salvam ao sair do campo)"
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== lead.notes && save({ notes })}
            className="w-full resize-y rounded-md border border-brisa bg-papel px-2 py-1.5"
          />
        </label>
      </div>
      {saved && (
        <p role="status" className="mt-1 text-xs text-pedra">
          {saved}
        </p>
      )}
    </article>
  );
}
