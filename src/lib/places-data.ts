/** Códigos ISO dos países; os nomes saem em português pelo Intl. */
const CODES =
  "AR BO CL CO EC PY PE UY VE MX US CA PT ES FR IT DE GB IE NL BE CH AT SE NO DK FI PL AO MZ CV ST GW TL JP CN KR IN AU NZ ZA EG MA NG IL AE SA TR RU CR PA DO CU GT HN SV NI JM PR".split(" ");

export function countryList(): string[] {
  const names = new Intl.DisplayNames(["pt-BR"], { type: "region" });
  const list = CODES.map((c) => names.of(c) ?? c).sort((a, b) => a.localeCompare(b, "pt-BR"));
  return ["Brasil", ...list];
}

export const SALVADOR_BAIRROS = [
  "Barra", "Barris", "Boca do Rio", "Brotas", "Cabula", "Caminho das Árvores", "Campo Grande", "Canela",
  "Centro", "Comércio", "Costa Azul", "Federação", "Garcia", "Graça", "Imbuí", "Itaigara", "Itapuã",
  "Jaguaribe", "Liberdade", "Nazaré", "Ondina", "Pernambués", "Pituba", "Piatã", "Pelourinho",
  "Ribeira", "Rio Vermelho", "São Caetano", "Stella Maris", "Stiep", "Tancredo Neves", "Uruguai", "Vitória",
];

export const SEGMENTOS = [
  "autoescola", "oficina mecânica", "restaurante", "escritório de advocacia", "clínica odontológica",
  "salão de beleza", "barbearia", "academia", "pet shop", "clínica veterinária", "imobiliária",
  "contabilidade", "padaria", "loja de roupas", "farmácia", "escola particular",
];
