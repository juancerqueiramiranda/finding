"use client";

import { useEffect, useId, useMemo, useState } from "react";
import type { Area } from "@/lib/area";
import { countryList, SALVADOR_BAIRROS } from "@/lib/places-data";

type Uf = { sigla: string; nome: string };

const field =
  "w-full rounded-lg border border-brisa bg-white px-3 py-2 text-tinta disabled:bg-papel disabled:text-pedra";
const label = "mb-1 block text-sm font-bold text-pedra";

export function AreaPicker({
  value,
  onChange,
}: {
  value: Area;
  onChange: (a: Area) => void;
}) {
  const id = useId();
  const countries = useMemo(() => countryList(), []);
  const isBrasil = value.country === "Brasil";
  const [ufs, setUfs] = useState<Uf[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [citiesState, setCitiesState] = useState<
    "idle" | "loading" | "ok" | "error"
  >("idle");

  useEffect(() => {
    if (!isBrasil || ufs.length) return;
    fetch("/api/areas")
      .then((r) => r.json())
      .then((d) => setUfs(d.states ?? []))
      .catch(() => setUfs([]));
  }, [isBrasil, ufs.length]);

  useEffect(() => {
    setCities([]);
    if (!isBrasil || !value.state) {
      setCitiesState("idle");
      return;
    }
    setCitiesState("loading");
    let cancelled = false;
    fetch(`/api/areas?state=${encodeURIComponent(value.state)}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const list: string[] = Array.isArray(d.cities) ? d.cities : [];
        setCities(list);
        setCitiesState(list.length ? "ok" : "error");
      })
      .catch(() => !cancelled && setCitiesState("error"));
    return () => {
      cancelled = true;
    };
  }, [isBrasil, value.state]);

  const set = (patch: Partial<Area>) => onChange({ ...value, ...patch });
  const isSalvador = (value.city ?? "").toLowerCase() === "salvador";

  return (
    <fieldset className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <legend className="sr-only">Área da busca</legend>
      <div>
        <label className={label} htmlFor={`${id}-pais`}>
          País
        </label>
        <select
          id={`${id}-pais`}
          className={field}
          value={value.country}
          onChange={(e) =>
            onChange({
              country: e.target.value,
              state: "",
              city: "",
              neighborhood: "",
            })
          }
        >
          {countries.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={label} htmlFor={`${id}-estado`}>
          Estado
        </label>
        {isBrasil && ufs.length > 0 ? (
          <select
            id={`${id}-estado`}
            className={field}
            value={value.state ?? ""}
            onChange={(e) =>
              set({ state: e.target.value, city: "", neighborhood: "" })
            }
          >
            <option value="">Todos</option>
            {ufs.map((u) => (
              <option key={u.sigla} value={u.sigla}>
                {u.nome}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={`${id}-estado`}
            className={field}
            value={value.state ?? ""}
            placeholder="Todos"
            onChange={(e) => set({ state: e.target.value })}
          />
        )}
      </div>
      <div>
        <label className={label} htmlFor={`${id}-cidade`}>
          Cidade
        </label>
        {isBrasil && citiesState !== "error" ? (
          <select
            id={`${id}-cidade`}
            className={field}
            value={value.city ?? ""}
            disabled={!value.state || citiesState === "loading"}
            title={!value.state ? "Escolha um estado primeiro" : undefined}
            onChange={(e) => set({ city: e.target.value, neighborhood: "" })}
          >
            {!value.state ? (
              <option value="">Escolha o estado</option>
            ) : citiesState === "loading" ? (
              <option value={value.city ?? ""}>Carregando cidades…</option>
            ) : (
              <>
                <option value="">Todas as cidades</option>
                {value.city && !cities.includes(value.city) && (
                  <option value={value.city}>{value.city}</option>
                )}
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </>
            )}
          </select>
        ) : (
          <input
            id={`${id}-cidade`}
            className={field}
            value={value.city ?? ""}
            placeholder="Todas"
            onChange={(e) => set({ city: e.target.value, neighborhood: "" })}
          />
        )}
      </div>
      <div>
        <label className={label} htmlFor={`${id}-bairro`}>
          Bairro
        </label>
        <input
          id={`${id}-bairro`}
          className={field}
          list={`${id}-bairros`}
          value={value.neighborhood ?? ""}
          placeholder={value.city ? "Todos" : "Escolha a cidade"}
          disabled={!value.city}
          onChange={(e) => set({ neighborhood: e.target.value })}
        />
        <datalist id={`${id}-bairros`}>
          {(isSalvador ? SALVADOR_BAIRROS : []).map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </div>
    </fieldset>
  );
}
