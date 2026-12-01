/**
 * Uma data com o grau de certeza que se tem dela (ADR 0004). Cada forma corresponde a uma do
 * GEDCOM. A data desconhecida não é uma forma: é o campo ausente.
 *
 * Comparar duas datas incertas dá sim, não ou talvez; a margem do "por volta de" é configuração
 * (`toleranciaPorVoltaDe`, ADR 0006).
 */
export type DataIncerta =
  /** Data conhecida, com a precisão que se tem: só o ano, ano e mês, ou o dia. */
  | { readonly tipo: "em"; readonly ano: number; readonly mes?: number; readonly dia?: number }
  /** "c. 1930" (`ABT` no GEDCOM). */
  | { readonly tipo: "por_volta_de"; readonly ano: number }
  /** "entre 1925 e 1935" (`BET ... AND`). */
  | { readonly tipo: "entre"; readonly de: number; readonly ate: number }
  /** "antes de 1950" (`BEF`). */
  | { readonly tipo: "antes_de"; readonly ano: number }
  /** "depois de 1950" (`AFT`). */
  | { readonly tipo: "depois_de"; readonly ano: number };
