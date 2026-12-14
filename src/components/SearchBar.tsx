"use client";

import { useState } from "react";
import { DEFAULT_AREA, isBroad, type Area } from "@/lib/area";
import { SEGMENTOS } from "@/lib/places-data";
import { AreaPicker } from "./AreaPicker";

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
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (segment.trim()) onSubmit({ segment: segment.trim(), area });
      }}
    >
      <div>
        <label htmlFor="segmento" className="mb-1 block text-sm font-bold text-pedra">
          O que você procura
        </label>
        <input
          id="segmento"
          list="segmentos"
          required
          value={segment}
          onChange={(e) => setSegment(e.target.value)}
          placeholder="oficina mecânica, autoescola, dentista…"
          className="w-full rounded-md border border-brisa bg-white px-3 py-2.5 font-display text-lg"
        />
        <datalist id="segmentos">
          {SEGMENTOS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <AreaPicker value={area} onChange={setArea} />
      {isBroad(area) && (
        <p className="text-sm text-pedra">
          Em estado ou país inteiro, o Google devolve no máximo 60 negócios por busca. Para cobrir tudo, crie buscas
          automáticas por cidade.
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-mar px-5 py-2.5 font-bold text-white hover:bg-tinta disabled:opacity-60"
      >
        {busy ? "Buscando…" : submitLabel}
      </button>
    </form>
  );
}
