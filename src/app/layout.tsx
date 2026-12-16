import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finding",
  description: "Prospecção de clientes para sites e sistemas",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { title: "Finding", capable: true },
};

export const viewport: Viewport = { themeColor: "#13294b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="overflow-x-hidden antialiased">{children}</body>
    </html>
  );
}
