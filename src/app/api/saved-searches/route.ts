import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { savedSearches } from "@/db/schema";
import { encodeSavedSegments, parseManySearchInput } from "@/lib/validate";

export async function POST(req: Request) {
  const input = parseManySearchInput(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Escolha pelo menos o país." }, { status: 400 });
  const [row] = await getDb()
    .insert(savedSearches)
    .values({ segment: encodeSavedSegments(input.segments), ...input.area })
    .returning();
  return NextResponse.json(row);
}
