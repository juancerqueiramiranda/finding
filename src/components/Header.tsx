"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

const NAV = [
  { href: "/", label: "Leads", short: "Leads" },
  { href: "/buscas", label: "Buscas automáticas", short: "Automáticas" },
];

export function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-[1000] flex h-[60px] items-center justify-between gap-3 bg-tinta px-4 text-white sm:px-6 lg:h-16">
      <Link href="/" aria-label="Finding, início">
        <Logo />
      </Link>
      <nav className="flex items-center gap-1 rounded-full bg-white/10 p-1 text-sm">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={path === n.href ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 whitespace-nowrap sm:px-4 transition-colors ${
              path === n.href
                ? "bg-lente font-bold text-tinta"
                : "text-white/85 hover:text-white"
            }`}
          >
            <span className="sm:hidden">{n.short}</span>
            <span className="hidden sm:inline">{n.label}</span>
          </Link>
        ))}
      </nav>
    </header>
  );
}
