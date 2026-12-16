import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { monthlyLimit } from "@/lib/quota";
import { runSearchMany } from "@/lib/search";
import { parseManySearchInput } from "@/lib/validate";

export const maxDuration = 60;

export async function POST(req: Request) {
  const input = parseManySearchInput(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Escolha pelo menos o país." }, { status: 400 });
  try {
    const r = await runSearchMany(getDb(), input.segments, input.area, {
      apiKey: process.env.GOOGLE_PLACES_API_KEY,
      limit: monthlyLimit(),
    });
    if (r.segments === 0 && r.quotaReached) {
      return NextResponse.json(
        { error: "O limite de buscas do mês acabou. Ele volta no dia 1º ou pode ser ajustado em MONTHLY_SEARCH_LIMIT." },
        { status: 409 },
      );
    }
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: `A busca falhou: ${(e as Error).message}` }, { status: 502 });
  }
}
