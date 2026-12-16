import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { importOsm, parseImportInput } from "@/lib/import-osm";

export const maxDuration = 60;

/** Recebe os negócios que o navegador buscou direto no OpenStreetMap e grava no banco. */
export async function POST(req: Request) {
  const input = parseImportInput(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Dados da busca inválidos." }, { status: 400 });
  return NextResponse.json(await importOsm(getDb(), input));
}
