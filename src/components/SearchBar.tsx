"use client";

import { useState } from "react";
import { DEFAULT_AREA, isBroad, type Area } from "@/lib/area";
import { SEGMENTOS } from "@/lib/places-data";
import { AreaPicker } from "./AreaPicker";
import { SearchIcon } from "./icons";

export type SearchSubmit = { segments: string[]; area: Area };

const VISIBLE_CHIPS = 6;

export function SearchBar({
  onSubmit,
  busy,
  submitLabel,
  hasKey = false,
}: {
  onSubmit: (s: SearchSubmit) => void;
  busy: boolean;
  submitLabel?: string;
  hasKey?: boolean;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [area, setArea] = useState<Area>(DEFAULT_AREA);

  const extra = selected.filter((s) => !SEGMENTOS.includes(s));
  const chips = [...extra, ...SEGMENTOS];
  const limit = Math.max(VISIBLE_CHIPS, extra.length + 3);
  // Os ramos marcados aparecem sempre, mesmo quando estão no fim da lista.
  const visible = showAll ? chips : chips.filter((c, i) => i < limit || selected.includes(c));
  const all = selected.length === 0;
  const count = all ? SEGMENTOS.length : selected.length;

  function toggle(s: string) {
    setSelected((cur) =>
      cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s],
    );
  }

  function addCustom() {
    const v = custom.trim();
    if (v && !selected.some((s) => s.toLowerCase() === v.toLowerCase()))
      setSelected((cur) => [...cur, v]);
    setCustom("");
  }

  const label =
    submitLabel ??
    (busy
      ? "Buscando…"
      : all
        ? "Buscar em todos os ramos"
        : count === 1
          ? `Buscar ${selected[0]}`
          : `Buscar ${count} ramos`);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (custom.trim()) {
          addCustom();
          return;
        }
        onSubmit({ segments: selected, area });
      }}
    >
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-pedra">
          Quais ramos?
        </legend>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelected([])}
            aria-pressed={all}
            className={`rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors ${
              all ? "bg-tinta text-white" : "bg-papel text-tinta hover:bg-brisa"
            }`}
          >
            Todos os ramos
          </button>
          {visible.map((s) => {
            const on = selected.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggle(s)}
                aria-pressed={on}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                  on
                    ? "bg-mar font-bold text-white"
                    : "bg-papel text-tinta hover:bg-brisa"
                }`}
              >
                {s}
              </button>
            );
          })}
          {chips.length > visible.length && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="px-2 py-1.5 text-sm font-bold text-mar underline"
            >
              mais {chips.length - visible.length}
            </button>
          )}
        </div>
        <div className="relative mt-3">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-pedra" />
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            onBlur={addCustom}
            aria-label="Adicionar outro ramo"
            placeholder="Outro ramo? Digite e aperte Enter"
            className="w-full rounded-xl border border-brisa bg-white py-2.5 pr-3 pl-9 text-sm focus:border-mar focus:outline-none"
          />
        </div>
      </fieldset>

      <div>
        <p className="mb-2 text-sm font-bold text-pedra">
          Onde? Escolha o país e, se quiser, o estado, a cidade e o bairro.
        </p>
        <AreaPicker value={area} onChange={setArea} />
      </div>

      {isBroad(area) && (
        <p className="rounded-lg bg-papel px-3 py-2 text-sm text-pedra">
          Em estado ou país inteiro, o Google devolve uma amostra dos negócios.
          Para cobrir tudo, crie buscas automáticas por cidade.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-lente px-6 py-3 font-display text-lg font-bold text-tinta shadow-[0_2px_0_#c9a21f] transition hover:brightness-105 active:translate-y-px disabled:opacity-60 sm:w-auto"
        >
          {label}
        </button>
        {hasKey && !submitLabel && (
          <p className="text-xs text-pedra">
            {count === 1
              ? "Usa até 3 buscas da sua cota."
              : `Usa até ${count} buscas da sua cota (uma por ramo).`}
          </p>
        )}
      </div>
    </form>
  );
}
