"use client";

import { useState } from "react";
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/db/schema";
import { buildContactLinks } from "@/lib/links";
import { BAND_LABEL, type Band } from "@/lib/priority";
import { CONTACT_ICON, PinIcon } from "./icons";

export const STATUS_LABEL: Record<LeadStatus, string> = {
  novo: "Novo",
  contatado: "Contatado",
  respondeu: "Respondeu",
  proposta: "Proposta enviada",
  fechado: "Fechado",
  perdido: "Perdido",
};

const SITE: Record<string, { label: string; tone: string }> = {
  pendente: { label: "Site ainda não analisado", tone: "bg-papel text-pedra" },
  sem_site: {
    label: "Nenhum site encontrado",
    tone: "bg-alerta/10 text-alerta",
  },
  quebrado: { label: "Site fora do ar", tone: "bg-alerta/10 text-alerta" },
  nao_mobile: {
    label: "Site não funciona no celular",
    tone: "bg-[#fff4d6] text-[#8a6500]",
  },
  ok: { label: "Site funcionando", tone: "bg-[#e3f3ea] text-[#1c7c54]" },
};

const BAND_STYLE: Record<Band, { avatar: string; pill: string }> = {
  alta: { avatar: "bg-lente text-tinta", pill: "bg-lente text-tinta" },
  media: { avatar: "bg-mar text-white", pill: "bg-mar/15 text-mar" },
  baixa: { avatar: "bg-brisa text-pedra", pill: "bg-brisa text-pedra" },
};

function initials(name: string) {
  const clean = name.replace(/^\[Exemplo\]\s*/, "");
  return (
    clean
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || clean.slice(0, 1).toUpperCase()
  );
}

export function LeadCard({
  lead,
  onChanged,
}: {
  lead: Lead;
  onChanged: () => void;
}) {
  const [status, setStatus] = useState(lead.status as LeadStatus);
  const [notes, setNotes] = useState(lead.notes);
  const [saved, setSaved] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const band = lead.band as Band;
  const links = buildContactLinks(lead);
  const site = SITE[lead.siteStatus] ?? SITE.pendente;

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
      className={`rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(19,41,75,.06),0_4px_16px_rgba(19,41,75,.05)] transition-shadow sm:p-5`}
    >
      <div className="flex gap-3.5">
        <div
          aria-hidden="true"
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl font-display text-lg font-bold ${BAND_STYLE[band].avatar}`}
        >
          {initials(lead.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <h2 className="font-display text-xl leading-snug font-bold">
              <span className={band === "alta" ? "grifo" : ""}>
                {lead.name}
              </span>
            </h2>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${BAND_STYLE[band].pill}`}
            >
              Prioridade {BAND_LABEL[band].toLowerCase()} · {lead.score}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-pedra">
            {[lead.primaryType, lead.neighborhood, lead.city]
              .filter(Boolean)
              .join(", ")}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            {lead.rating !== null && (
              <span className="font-bold">
                <span className="text-[#e0a800]" aria-hidden="true">
                  ★
                </span>{" "}
                {lead.rating.toLocaleString("pt-BR", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                <span className="font-normal text-pedra">
                  {" "}
                  ({lead.ratingCount ?? 0} avaliações)
                </span>
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${site.tone}`}
            >
              {site.label}
            </span>
            {lead.siteStatus === "pendente" && (
              <button
                onClick={analyze}
                disabled={analyzing}
                className="text-xs font-bold text-mar underline"
              >
                {analyzing ? "analisando…" : "analisar agora"}
              </button>
            )}
          </div>
        </div>
      </div>

      {lead.address && (
        <p className="mt-3 flex items-start gap-1.5 text-sm text-tinta/80">
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-mar" />
          {lead.address}
        </p>
      )}

      <div className="mt-3 grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
        {links.map((l) => {
          const Icon = CONTACT_ICON[l.kind];
          const wa = l.kind === "whatsapp";
          return (
            <a
              key={l.kind}
              href={l.href}
              target={l.href.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2.5 text-center text-[11px] leading-tight font-bold transition-colors sm:flex-row sm:gap-1.5 sm:rounded-lg sm:px-3 sm:py-2 sm:text-sm ${
                wa
                  ? "bg-[#1c7c54] text-white hover:bg-[#145c3e]"
                  : "border border-brisa bg-white text-tinta hover:border-mar hover:text-mar"
              }`}
            >
              <Icon className="h-5 w-5 sm:h-4 sm:w-4" />
              {l.label}
            </a>
          );
        })}
        {links.length === 0 && (
          <span className="col-span-4 text-sm text-pedra">
            Nenhum contato encontrado.
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-2 border-t border-papel pt-3 sm:grid-cols-[190px_1fr]">
        <label className="text-sm">
          <span className="sr-only">Status</span>
          <select
            value={status}
            onChange={(e) => {
              const s = e.target.value as LeadStatus;
              setStatus(s);
              save({ status: s });
            }}
            className="w-full rounded-lg border border-brisa bg-papel px-2.5 py-2 font-bold"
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
            placeholder="Anotações (salvam quando você sai do campo)"
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== lead.notes && save({ notes })}
            className="w-full resize-y rounded-lg border border-brisa bg-papel px-2.5 py-2"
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
