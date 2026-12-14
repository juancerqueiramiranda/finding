import { desc } from "drizzle-orm";
import { Header } from "@/components/Header";
import { SavedSearchesView } from "@/components/SavedSearchesView";
import { SetupNotice } from "@/components/SetupNotice";
import { getDb } from "@/db";
import { savedSearches } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function BuscasPage() {
  if (!process.env.DATABASE_URL) return <SetupNotice />;
  const rows = await getDb().select().from(savedSearches).orderBy(desc(savedSearches.createdAt));
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Buscas automáticas</h1>
        <p className="mt-2 max-w-prose text-pedra">
          Toda manhã o Finding repete as buscas ligadas aqui e coloca os negócios novos na sua lista. Também analisa os
          sites que ainda não foram verificados.
        </p>
        <SavedSearchesView searches={rows} />
      </main>
    </>
  );
}
