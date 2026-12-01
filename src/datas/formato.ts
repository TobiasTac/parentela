import type { ProblemaNosDados } from "../erros/index.js";
import type { DataIncerta } from "./data-incerta.js";

/** Os campos de cada forma, além de `tipo`. Qualquer outro campo é recusado. */
const camposDaForma: Readonly<Record<DataIncerta["tipo"], readonly string[]>> = {
  em: ["ano", "mes", "dia"],
  por_volta_de: ["ano"],
  entre: ["de", "ate"],
  antes_de: ["ano"],
  depois_de: ["ano"],
};

const ehForma = (tipo: unknown): tipo is DataIncerta["tipo"] =>
  typeof tipo === "string" && Object.hasOwn(camposDaForma, tipo);

/** Se o valor é um objeto comum, criado por `{}` ou vindo do JSON. */
export function ehObjetoSimples(valor: unknown): valor is Readonly<Record<string, unknown>> {
  if (typeof valor !== "object" || valor === null) return false;
  const prototipo: unknown = Object.getPrototypeOf(valor);
  return prototipo === Object.prototype || prototipo === null;
}

/** Ano bissexto no calendário gregoriano. */
function ehBissexto(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

/** Quantos dias o mês tem, no calendário gregoriano. */
export function diasNoMes(ano: number, mes: number): number {
  if (mes === 2) return ehBissexto(ano) ? 29 : 28;
  return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

/**
 * Confere se o valor é uma `DataIncerta` válida (ADR 0004) e devolve todos os problemas, cada um
 * com o lugar onde está. Lista vazia quer dizer que a data é válida.
 *
 * Um campo com `undefined` conta como ausente. Anos são inteiros; mês vai de 1 a 12; o dia exige o
 * mês e respeita o tamanho do mês, com os bissextos do calendário gregoriano; "entre" não pode vir
 * invertido.
 */
export function problemasDaData(valor: unknown, onde: string): ProblemaNosDados[] {
  const problema = (lugar: string, mensagem: string): ProblemaNosDados => ({
    code: "DADO_INVALIDO",
    mensagem,
    onde: lugar,
  });

  if (!ehObjetoSimples(valor)) return [problema(onde, "A data precisa ser um objeto.")];

  const tipo = valor.tipo;
  if (!ehForma(tipo)) {
    return [
      problema(
        `${onde}.tipo`,
        `Forma de data desconhecida: ${tipo === undefined ? "ausente" : JSON.stringify(tipo)}. Use "em", ` +
          `"por_volta_de", "entre", "antes_de" ou "depois_de".`,
      ),
    ];
  }

  const problemas: ProblemaNosDados[] = [];
  const permitidos = camposDaForma[tipo];
  for (const [campo, item] of Object.entries(valor)) {
    if (campo !== "tipo" && item !== undefined && !permitidos.includes(campo)) {
      problemas.push(problema(`${onde}.${campo}`, `A forma "${tipo}" não tem o campo ${campo}.`));
    }
  }

  /** Confere um campo inteiro; devolve o número quando ele é válido. */
  const inteiro = (campo: string, obrigatorio: boolean): number | undefined => {
    const item = valor[campo];
    if (item === undefined) {
      if (obrigatorio) problemas.push(problema(`${onde}.${campo}`, `Falta o campo ${campo}.`));
      return undefined;
    }
    if (typeof item !== "number" || !Number.isSafeInteger(item)) {
      problemas.push(problema(`${onde}.${campo}`, `${campo} precisa ser um número inteiro.`));
      return undefined;
    }
    return item;
  };

  switch (tipo) {
    case "em": {
      const ano = inteiro("ano", true);
      const mes = inteiro("mes", false);
      const dia = inteiro("dia", false);
      if (mes !== undefined && (mes < 1 || mes > 12)) {
        problemas.push(problema(`${onde}.mes`, `Mês ${String(mes)} não existe: use de 1 a 12.`));
      }
      if (valor.dia !== undefined && valor.mes === undefined) {
        problemas.push(problema(`${onde}.dia`, "Dia sem mês: informe o mês também."));
      } else if (
        dia !== undefined &&
        ano !== undefined &&
        mes !== undefined &&
        mes >= 1 &&
        mes <= 12
      ) {
        if (dia < 1 || dia > diasNoMes(ano, mes)) {
          problemas.push(
            problema(
              `${onde}.dia`,
              `Dia ${String(dia)} não existe em ${String(mes)}/${String(ano)}.`,
            ),
          );
        }
      }
      break;
    }
    case "entre": {
      const de = inteiro("de", true);
      const ate = inteiro("ate", true);
      if (de !== undefined && ate !== undefined && de > ate) {
        problemas.push(
          problema(onde, `"entre" invertido: de ${String(de)} vem depois de ate ${String(ate)}.`),
        );
      }
      break;
    }
    case "por_volta_de":
    case "antes_de":
    case "depois_de":
      inteiro("ano", true);
      break;
    default:
      return tipo satisfies never;
  }

  return problemas;
}
