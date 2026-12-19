"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SavedSearch } from "@/db/schema";
import { areaLabel } from "@/lib/area";
import { decodeSavedSegments } from "@/lib/validate";
import { SearchBar, type SearchSubmit } from "./SearchBar";

export function SavedSearchesView({ searches }: { searches: SavedSearch[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState<number | null>(null);
  const [runMsg, setRunMsg] = useState<{ id: number; text: string; bad?: boolean } | null>(null);

  async function add(s: SearchSubmit) {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/saved-searches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(s),
    });
    setBusy(false);
    if (!res.ok)
      setError(
        (await res.json().catch(() => ({}))).error ?? "Não deu para salvar.",
      );
    router.refresh();
  }

  async function toggle(id: number, active: boolean) {
    await fetch(`/api/saved-searches/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    router.refresh();
  }

  async function runNow(id: number) {
    setRunning(id);
    setRunMsg(null);
    const res = await fetch(`/api/saved-searches/${id}`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    setRunning(null);
    if (!res.ok) {
      const text =
        body.error ??
        (res.status === 504
          ? "A busca demorou demais e foi cortada. Em cidades grandes, tente um bairro ou menos ramos."
          : `Não deu para buscar agora (erro ${res.status}).`);
      setRunMsg({ id, text, bad: true });
    } else {
      const parts = [
        body.created === 1 ? "1 lead novo" : `${body.created ?? 0} leads novos`,
        body.existing ? `${body.existing} já estavam na lista` : null,
      ].filter(Boolean);
      setRunMsg({ id, text: `Pronto: ${parts.join(", ")}.` });
    }
    router.refresh();
  }

  async function remove(id: number) {
    await fetch(`/api/saved-searches/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <>
      <section className="mt-6 bg-white p-5">
        <h2 className="mb-3 font-display text-xl font-bold">
          Nova busca automática
        </h2>
        <SearchBar
          onSubmit={add}
          busy={busy}
          submitLabel="Salvar busca automática"
        />
        {error && <p className="mt-2 text-sm font-bold text-alerta">{error}</p>}
      </section>

      <section className="mt-6">
        {searches.length === 0 ? (
          <p className="text-pedra">Nenhuma busca automática ainda.</p>
        ) : (
          <ul className="divide-y divide-brisa bg-white">
            {searches.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <p
                    className={`font-display text-lg font-bold ${s.active ? "" : "text-pedra line-through"}`}
                  >
                    {decodeSavedSegments(s.segment).join(", ") ||
                      "Todos os ramos"}
                  </p>
                  <p className="text-sm text-pedra">
                    {areaLabel(s)}
                    {s.lastRunAt &&
                      ` · última vez em ${new Date(s.lastRunAt).toLocaleDateString("pt-BR")}`}
                  </p>
                  {runMsg?.id === s.id && (
                    <p className={`mt-1 text-sm font-bold ${runMsg.bad ? "text-alerta" : ""}`}>
                      {runMsg.text}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 text-sm">
                  <button
                    onClick={() => runNow(s.id)}
                    disabled={running !== null}
                    className="rounded-md bg-lente px-3 py-1.5 font-bold disabled:opacity-60"
                  >
                    {running === s.id ? "Buscando…" : "Buscar agora"}
                  </button>
                  <button
                    onClick={() => toggle(s.id, !s.active)}
                    className="rounded-md bg-brisa px-3 py-1.5 font-bold"
                  >
                    {s.active ? "Pausar" : "Ligar"}
                  </button>
                  <button
                    onClick={() => remove(s.id)}
                    className="rounded-md px-3 py-1.5 text-alerta hover:bg-brisa"
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
