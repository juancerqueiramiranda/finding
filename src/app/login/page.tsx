"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";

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
      setError((await res.json().catch(() => ({}))).error ?? "Não deu para entrar.");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-tinta px-6 text-white">
      <form onSubmit={entrar} className="w-full max-w-sm space-y-5">
        <Logo size={44} />
        <p className="text-white/80">Encontre negócios que precisam de um site.</p>
        <div>
          <label htmlFor="senha" className="mb-1 block text-sm font-bold">
            Senha
          </label>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md px-3 py-2.5 text-tinta"
          />
        </div>
        {error && (
          <p role="alert" className="font-bold text-lente">
            {error}
          </p>
        )}
        <button disabled={busy} className="w-full rounded-md bg-lente py-2.5 font-bold text-tinta disabled:opacity-60">
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
