export type SiteStatus = "pendente" | "sem_site" | "quebrado" | "nao_mobile" | "ok";
export type Band = "alta" | "media" | "baixa";

export type PriorityInput = {
  siteStatus: SiteStatus;
  https: boolean | null;
  rating: number | null;
  ratingCount: number | null;
  hasMobile: boolean;
};

const SITE_POINTS: Record<SiteStatus, number> = {
  pendente: 0,
  sem_site: 50,
  quebrado: 35,
  nao_mobile: 25,
  ok: 0,
};

/** Quanto maior a nota, maior a chance de o negócio precisar de um site novo. */
export function computePriority(i: PriorityInput): { score: number; band: Band } {
  let score = SITE_POINTS[i.siteStatus];
  const hasSite = i.siteStatus === "ok" || i.siteStatus === "nao_mobile";
  if (hasSite && i.https === false) score += 10;
  if (i.rating !== null && i.rating >= 4.5) score += 10;
  if (i.ratingCount !== null) {
    if (i.ratingCount >= 200) score += 15;
    else if (i.ratingCount >= 50) score += 10;
  }
  if (i.hasMobile) score += 10;
  const band: Band = score >= 60 ? "alta" : score >= 35 ? "media" : "baixa";
  return { score, band };
}

export const BAND_LABEL: Record<Band, string> = { alta: "Alta", media: "Média", baixa: "Baixa" };
