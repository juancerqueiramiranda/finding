"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "./Logo";

const NAV = [
  { href: "/", label: "Leads" },
  { href: "/buscas", label: "Buscas automáticas" },
];

export function Header() {
  const path = usePathname();
  const router = useRouter();
  async function sair() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
  }
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 bg-tinta px-4 py-3 text-white sm:px-6">
      <Link href="/" aria-label="Finding, início">
        <Logo />
      </Link>
      <nav className="flex items-center gap-1 text-sm">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={path === n.href ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 ${path === n.href ? "bg-white/15 font-bold" : "hover:bg-white/10"}`}
          >
            {n.label}
          </Link>
        ))}
        <button onClick={sair} className="rounded-md px-3 py-1.5 text-white/80 hover:bg-white/10">
          Sair
        </button>
      </nav>
    </header>
  );
}
