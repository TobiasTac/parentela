import { ErroParentela } from "../erros/index.js";
import type { DataIncerta } from "./data-incerta.js";
import { problemasDaData } from "./formato.js";

/**
 * A margem padrão do "por volta de", em anos (ADR 0006): "c. 1930" vai de 1925 a 1935.
 */
export const TOLERANCIA_POR_VOLTA_DE_PADRAO = 5;

/**
 * O resultado de comparar duas datas incertas: a primeira é com certeza `"antes"` ou `"depois"`
 * da segunda, ou `"talvez"`, quando os dados não permitem afirmar (ADR 0004).
 */
export type ComparacaoDeDatas = "antes" | "depois" | "talvez";

/** As opções de `compararDatas`. Na árvore, vêm da configuração de `criarArvore`. */
export interface OpcoesDeComparacao {
  /** Margem, em anos inteiros, do "por volta de". Padrão: 5. */
  readonly toleranciaPorVoltaDe?: number;
}

/**
 * Os anos que uma data pode ser, do primeiro ao último, com as pontas incluídas. "Antes de" e
 * "depois de" não têm limite do outro lado: as pontas são infinitas.
 *
 * `antes_de 1950` exclui o próprio 1950 (vai até 1949), como o `BEF` do GEDCOM; `depois_de` é o
 * espelho.
 */
export function intervaloDeAnos(
  data: DataIncerta,
  toleranciaPorVoltaDe: number = TOLERANCIA_POR_VOLTA_DE_PADRAO,
): { readonly de: number; readonly ate: number } {
  switch (data.tipo) {
    case "em":
      return { de: data.ano, ate: data.ano };
    case "por_volta_de":
      return { de: data.ano - toleranciaPorVoltaDe, ate: data.ano + toleranciaPorVoltaDe };
    case "entre":
      return { de: data.de, ate: data.ate };
    case "antes_de":
      return { de: -Infinity, ate: data.ano - 1 };
    case "depois_de":
      return { de: data.ano + 1, ate: Infinity };
    default:
      return data satisfies never;
  }
}

/**
 * O intervalo com a precisão do dia, como chaves `ano * 10000 + mes * 100 + dia`, que comparam na
 * mesma ordem do calendário. Só a forma `"em"` tem mês e dia; nas outras, o ano vai de 1/1 a 31/12.
 */
function intervaloDeDias(data: DataIncerta, tolerancia: number): readonly [number, number] {
  if (data.tipo === "em" && data.mes !== undefined) {
    const mes = data.ano * 10000 + data.mes * 100;
    return [mes + (data.dia ?? 1), mes + (data.dia ?? 31)];
  }
  const { de, ate } = intervaloDeAnos(data, tolerancia);
  return [de * 10000 + 101, ate * 10000 + 1231];
}

function conferirTolerancia(tolerancia: unknown): number {
  if (tolerancia === undefined) return TOLERANCIA_POR_VOLTA_DE_PADRAO;
  if (typeof tolerancia !== "number" || !Number.isSafeInteger(tolerancia) || tolerancia < 0) {
    throw new ErroParentela(
      "OPCAO_INVALIDA",
      `toleranciaPorVoltaDe precisa ser um número inteiro de anos, 0 ou mais; veio ${typeof tolerancia === "number" ? String(tolerancia) : typeof tolerancia}.`,
    );
  }
  return tolerancia;
}

function conferirData(data: unknown, nome: string): asserts data is DataIncerta {
  const [problema] = problemasDaData(data, nome);
  if (problema !== undefined) {
    throw new ErroParentela("DADO_INVALIDO", `${problema.onde}: ${problema.mensagem}`);
  }
}

/**
 * Compara duas datas incertas: diz se `a` vem com certeza antes ou depois de `b`, ou `"talvez"`.
 *
 * Cada data vira um intervalo (ADR 0004). Se o de `a` termina antes de o de `b` começar, é
 * `"antes"`; o contrário é `"depois"`; se os dois se sobrepõem, é `"talvez"`. Por isso a mesma data
 * exata dá `"talvez"`, e `1952` contra `maio de 1952` também. Mês e dia só contam na forma `"em"`.
 *
 * @example
 * ```ts
 * compararDatas(porVoltaDe(1930), ano(1952)); // "antes"
 * compararDatas(porVoltaDe(1930), ano(1932)); // "talvez": c. 1930 vai de 1925 a 1935
 * compararDatas(porVoltaDe(1930), ano(1932), { toleranciaPorVoltaDe: 1 }); // "antes"
 * ```
 *
 * @throws {ErroParentela} `DADO_INVALIDO`, se uma das datas estiver fora do formato;
 * `OPCAO_INVALIDA`, se a tolerância for negativa ou fracionária
 */
export function compararDatas(
  a: DataIncerta,
  b: DataIncerta,
  opcoes: OpcoesDeComparacao = {},
): ComparacaoDeDatas {
  conferirData(a, "a");
  conferirData(b, "b");
  const tolerancia = conferirTolerancia(opcoes.toleranciaPorVoltaDe);

  const [inicioA, fimA] = intervaloDeDias(a, tolerancia);
  const [inicioB, fimB] = intervaloDeDias(b, tolerancia);
  if (fimA < inicioB) return "antes";
  if (inicioA > fimB) return "depois";
  return "talvez";
}
