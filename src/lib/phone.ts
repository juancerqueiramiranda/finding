export type BrPhone = { ddd: string; number: string; isMobile: boolean };

/** Interpreta um telefone brasileiro em qualquer formato comum. */
export function parseBrPhone(raw: string | null | undefined): BrPhone | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (raw.trim().startsWith("+") && !digits.startsWith("55")) return null;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length !== 10 && digits.length !== 11) return null;
  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);
  if (ddd.startsWith("0")) return null;
  const isMobile = number.length === 9 && number.startsWith("9");
  if (number.length === 9 && !isMobile) return null;
  return { ddd, number, isMobile };
}

export function whatsappUrl(raw: string | null | undefined): string | null {
  const p = parseBrPhone(raw);
  return p && p.isMobile ? `https://wa.me/55${p.ddd}${p.number}` : null;
}

export function telUrl(raw: string | null | undefined): string | null {
  const p = parseBrPhone(raw);
  if (p) return `tel:+55${p.ddd}${p.number}`;
  const digits = (raw ?? "").replace(/\D/g, "");
  // Número de outro país, já com o código internacional.
  if (raw?.trim().startsWith("+") && digits.length >= 8 && digits.length <= 15) return `tel:+${digits}`;
  return null;
}
