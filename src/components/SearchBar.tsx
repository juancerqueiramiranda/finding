"use client";

import { useState } from "react";
import { DEFAULT_AREA, isBroad, type Area } from "@/lib/area";
import { SEGMENTOS } from "@/lib/places-data";
import { AreaPicker } from "./AreaPicker";
import { SearchIcon } from "./icons";

export type SearchSubmit = { segment: string; area: Area };

export function SearchBar({
  onSubmit,
  busy,
  submitLabel = "Buscar negócios",
}: {
  onSubmit: (s: SearchSubmit) => void;
  busy: boolean;
  submitLabel?: string;
}) {
  const [segment, setSegment] = useState("");
  const [area, setArea] = useState<Area>(DEFAULT_AREA);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (segment.trim()) onSubmit({ segment: segment.trim(), area });
      }}
    >
      <div>
        <label htmlFor="segmento" className="mb-1.5 block text-sm font-bold text-pedra">
          Que tipo de negócio você procura?
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-pedra" />
            <input
              id="segmento"
              list="segmentos"
              required
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              placeholder="oficina mecânica, autoescola, dentista…"
              className="w-full rounded-xl border-2 border-brisa bg-white py-3 pr-3 pl-11 font-display text-lg transition-colors focus:border-mar focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-lente px-6 py-3 font-display text-lg font-bold text-tinta shadow-[0_2px_0_#c9a21f] transition hover:brightness-105 active:translate-y-px disabled:opacity-60"
          >
            {busy ? "Buscando…" : submitLabel}
          </button>
        </div>
        <datalist id="segmentos">
          {SEGMENTOS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <AreaPicker value={area} onChange={setArea} />
      {isBroad(area) && (
        <p className="rounded-lg bg-papel px-3 py-2 text-sm text-pedra">
          Em estado ou país inteiro, o Google devolve no máximo 60 negócios por busca. Para cobrir tudo, crie buscas
          automáticas por cidade.
        </p>
      )}
    </form>
  );
}
