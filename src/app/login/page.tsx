"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      setError(
        (await res.json().catch(() => ({}))).error ?? "Não deu para entrar.",
      );
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-tinta px-6">
      <form
        onSubmit={entrar}
        className="flex w-full max-w-xs flex-col items-center gap-6"
      >
        <span className="flex items-center gap-3 text-white">
          <svg width="52" height="52" viewBox="0 0 64 64" aria-hidden="true">
            <circle
              cx="27"
              cy="27"
              r="14"
              fill="#ffd23f"
              stroke="currentColor"
              strokeWidth="5"
            />
            <path
              d="M37.5 37.5 51 51"
              stroke="currentColor"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-5xl font-bold tracking-tight">
            Finding
          </span>
        </span>
        <label htmlFor="senha" className="sr-only">
          Senha
        </label>
        <input
          id="senha"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          placeholder="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
          className="w-full rounded-xl border-2 border-white/20 bg-white/10 px-4 py-3 text-center text-lg text-white placeholder:text-white/50 focus:border-lente focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !password}
          className="w-full rounded-xl bg-lente py-3 font-display text-lg font-bold text-tinta transition hover:brightness-105 disabled:opacity-50"
        >
          {busy ? "Entrando…" : "Entrar"}
        </button>
        {error && (
          <p role="alert" className="text-center text-sm font-bold text-lente">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
