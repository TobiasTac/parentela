// Os textos dos rótulos do diagrama: datas, períodos e a proteção dos caracteres especiais.
import type { DataIncerta } from "../datas/index.js";

const doisDigitos = (numero: number): string => String(numero).padStart(2, "0");

/**
 * Uma data incerta como texto curto, em português (ADR 0006):
 *
 * | Forma        | Texto                                   |
 * | ------------ | --------------------------------------- |
 * | `em`         | `1925`, `03/1925` ou `10/03/1925`       |
 * | `por_volta_de` | `c. 1930`                             |
 * | `entre`      | `1920–1930`                             |
 * | `antes_de`   | `antes de 1950`                         |
 * | `depois_de`  | `depois de 1950`                        |
 */
export function textoDaData(data: DataIncerta): string {
  switch (data.tipo) {
    case "em":
      if (data.mes === undefined) return String(data.ano);
      if (data.dia === undefined) return `${doisDigitos(data.mes)}/${String(data.ano)}`;
      return `${doisDigitos(data.dia)}/${doisDigitos(data.mes)}/${String(data.ano)}`;
    case "por_volta_de":
      return `c. ${String(data.ano)}`;
    case "entre":
      return `${String(data.de)}–${String(data.ate)}`;
    case "antes_de":
      return `antes de ${String(data.ano)}`;
    case "depois_de":
      return `depois de ${String(data.ano)}`;
  }
}

/**
 * O período de uma vida ou de uma união: `1925–1995`. Um fim sem data sai como `?`, e um fim com
 * começo desconhecido também: `1925–?`, `?–1995`. Sem começo nem fim, o texto é vazio.
 */
export function textoDoPeriodo(
  inicio: DataIncerta | undefined,
  fim: { readonly data?: DataIncerta } | undefined,
): string {
  const comeco = inicio === undefined ? undefined : textoDaData(inicio);
  if (fim === undefined) return comeco ?? "";
  const termino = fim.data === undefined ? "?" : textoDaData(fim.data);
  return `${comeco ?? "?"}–${termino}`;
}

const entidades: Readonly<Record<string, string>> = {
  "#": "#35;",
  '"': "#quot;",
  "<": "#lt;",
  ">": "#gt;",
};

/**
 * Protege um texto do app para ficar dentro de um rótulo `"..."` do Mermaid. Aspas, `<`, `>` e `#`
 * viram as entidades que o Mermaid aceita, numa passada só, para o `#` das entidades não ser
 * trocado de novo. Uma quebra de linha vira espaço.
 */
export function protegerRotulo(texto: string): string {
  return texto
    .replace(/[#"<>]/g, (caractere) => entidades[caractere] ?? caractere)
    .replace(/\s*\n\s*/g, " ");
}
