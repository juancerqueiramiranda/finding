import { desc } from "drizzle-orm";
import { Header } from "@/components/Header";
import { LeadsView } from "@/components/LeadsView";
import { SetupNotice } from "@/components/SetupNotice";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { currentUsage, monthlyLimit } from "@/lib/quota";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!process.env.DATABASE_URL) return <SetupNotice />;
  const db = getDb();
  const [rows, used] = await Promise.all([
    db.select().from(leads).orderBy(desc(leads.score), desc(leads.createdAt)).limit(1000),
    currentUsage(db),
  ]);
  return (
    <>
      <Header />
      <main>
        <LeadsView leads={rows} hasKey={Boolean(process.env.GOOGLE_PLACES_API_KEY)} used={used} limit={monthlyLimit()} />
      </main>
    </>
  );
}
