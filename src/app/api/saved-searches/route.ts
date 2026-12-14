import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { savedSearches } from "@/db/schema";
import { parseSearchInput } from "@/lib/validate";

export async function POST(req: Request) {
  const input = parseSearchInput(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Informe o segmento e pelo menos o país." }, { status: 400 });
  const [row] = await getDb()
    .insert(savedSearches)
    .values({ segment: input.segment, ...input.area })
    .returning();
  return NextResponse.json(row);
}
