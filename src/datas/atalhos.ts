// Atalhos para escrever datas incertas sem o literal (ADR 0004). Como `idPessoa`, só montam o
// objeto e não conferem nada: a data é conferida quando entra na árvore ou em `vemAntesDe`.
import type { DataIncerta } from "./data-incerta.js";

type Forma<T extends DataIncerta["tipo"]> = Extract<DataIncerta, { readonly tipo: T }>;

/**
 * Uma data conhecida, com a precisão que se tem: `ano(1952)`, `ano(1952, 5)` ou `ano(1952, 5, 12)`.
 */
export function ano(ano: number, mes?: number, dia?: number): Forma<"em"> {
  if (mes === undefined) return { tipo: "em", ano };
  if (dia === undefined) return { tipo: "em", ano, mes };
  return { tipo: "em", ano, mes, dia };
}

/** "c. 1930": `porVoltaDe(1930)`. A margem vem de `toleranciaPorVoltaDe` (ADR 0006). */
export function porVoltaDe(ano: number): Forma<"por_volta_de"> {
  return { tipo: "por_volta_de", ano };
}

/** "entre 1925 e 1935", com as duas pontas incluídas: `entre(1925, 1935)`. */
export function entre(de: number, ate: number): Forma<"entre"> {
  return { tipo: "entre", de, ate };
}

/** "antes de 1950", incluindo 1950, como o `BEF` do GEDCOM 7: `antesDe(1950)`. */
export function antesDe(ano: number): Forma<"antes_de"> {
  return { tipo: "antes_de", ano };
}

/** "depois de 1950", incluindo 1950, como o `AFT` do GEDCOM 7: `depoisDe(1950)`. */
export function depoisDe(ano: number): Forma<"depois_de"> {
  return { tipo: "depois_de", ano };
}
