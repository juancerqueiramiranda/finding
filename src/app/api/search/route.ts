import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { monthlyLimit } from "@/lib/quota";
import { runSearch } from "@/lib/search";
import { parseSearchInput } from "@/lib/validate";

export const maxDuration = 60;

export async function POST(req: Request) {
  const input = parseSearchInput(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Informe o segmento e pelo menos o país." }, { status: 400 });
  try {
    const r = await runSearch(getDb(), input.segment, input.area, {
      apiKey: process.env.GOOGLE_PLACES_API_KEY,
      limit: monthlyLimit(),
    });
    if ("error" in r) {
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
