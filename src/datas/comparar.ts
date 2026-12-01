import { ErroParentela } from "../erros/index.js";
import type { DataIncerta } from "./data-incerta.js";
import { diasNoMes, problemasDaData } from "./formato.js";

/**
 * A margem padrão do "por volta de", em anos (ADR 0006): "c. 1930" vai de 1925 a 1935.
 */
export const TOLERANCIA_POR_VOLTA_DE_PADRAO = 5;

/**
 * A resposta a uma pergunta sobre datas incertas (ADR 0004): `"sim"` e `"nao"` quando os dados
 * permitem afirmar, `"talvez"` quando não permitem.
 */
export type RespostaIncerta = "sim" | "nao" | "talvez";

/** As opções de `vemAntesDe`. Na árvore, vêm da configuração de `criarArvore`. */
export interface OpcoesDeComparacao {
  /** Margem, em anos inteiros, do "por volta de". Padrão: 5. */
  readonly toleranciaPorVoltaDe?: number;
}

/**
 * Os anos que uma data pode ser, do primeiro ao último, com as pontas incluídas. "Antes de" e
 * "depois de" incluem o ano citado e não têm limite do outro lado: `antes_de 1950` vai de -∞ a
 * 1950, como o `BEF` do GEDCOM 7 ("no later than").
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
      return { de: -Infinity, ate: data.ano };
    case "depois_de":
      return { de: data.ano, ate: Infinity };
    default:
      return data satisfies never;
  }
}

/**
 * O primeiro e o último dia que a data pode ser, como chaves `ano * 10000 + mes * 100 + dia`, que
 * comparam na mesma ordem do calendário. As pontas são dias reais (o mês termina no último dia
 * dele), porque a resposta depende de as datas poderem ser iguais. Só a forma `"em"` tem mês e
 * dia; nas outras, cada ano vai de 1/1 a 31/12.
 */
function intervaloDeDias(data: DataIncerta, tolerancia: number): readonly [number, number] {
  if (data.tipo === "em" && data.mes !== undefined) {
    const mes = data.ano * 10000 + data.mes * 100;
    return [mes + (data.dia ?? 1), mes + (data.dia ?? diasNoMes(data.ano, data.mes))];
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
 * Responde se `a` vem antes de `b`, no sentido estrito: a mesma data não vem antes dela mesma.
 *
 * Cada data vira o intervalo dos dias que ela pode ser (ADR 0004). É `"sim"` quando todo dia
 * possível de `a` vem antes de todo dia possível de `b`; `"nao"` quando nenhum vem; `"talvez"` no
 * resto. Mês e dia só existem na forma `"em"`.
 *
 * Cada regra faz a pergunta de que precisa. Um bebê que nasce e morre no mesmo dia responde
 * `"nao"` a "o falecimento vem antes do nascimento?", e a regra não aponta nada; um genitor
 * nascido no mesmo dia do filho responde `"nao"` a "o genitor vem antes do filho?", e a regra
 * aponta um erro.
 *
 * @example
 * ```ts
 * vemAntesDe(porVoltaDe(1930), ano(1952)); // "sim"
 * vemAntesDe(porVoltaDe(1930), ano(1932)); // "talvez": c. 1930 vai de 1925 a 1935
 * vemAntesDe(porVoltaDe(1930), ano(1932), { toleranciaPorVoltaDe: 1 }); // "sim"
 * vemAntesDe(ano(1950, 3, 10), ano(1950, 3, 10)); // "nao": é o mesmo dia
 * vemAntesDe(ano(1950), ano(1950)); // "talvez": podem ser dias diferentes do ano
 * ```
 *
 * @throws {ErroParentela} `DADO_INVALIDO`, se uma das datas estiver fora do formato;
 * `OPCAO_INVALIDA`, se a tolerância for negativa ou fracionária
 */
export function vemAntesDe(
  a: DataIncerta,
  b: DataIncerta,
  opcoes: OpcoesDeComparacao = {},
): RespostaIncerta {
  conferirData(a, "a");
  conferirData(b, "b");
  const tolerancia = conferirTolerancia(opcoes.toleranciaPorVoltaDe);

  const [inicioA, fimA] = intervaloDeDias(a, tolerancia);
  const [inicioB, fimB] = intervaloDeDias(b, tolerancia);
  if (fimA < inicioB) return "sim"; // até o último dia de a vem antes do primeiro de b
  if (inicioA >= fimB) return "nao"; // nem o primeiro dia de a vem antes do último de b
  return "talvez";
}
