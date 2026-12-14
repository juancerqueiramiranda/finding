import { NextResponse } from "next/server";
import { listCities, listUfs } from "@/lib/ibge";

export async function GET(req: Request) {
  const uf = new URL(req.url).searchParams.get("state")?.toUpperCase();
  try {
    if (uf) return NextResponse.json({ cities: await listCities(uf) });
    return NextResponse.json({ states: await listUfs() });
  } catch {
    return NextResponse.json({ error: "Não deu para carregar a lista do IBGE agora. Digite o nome à mão." }, { status: 502 });
  }
}
