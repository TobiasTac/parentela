// A conferência das opções de `criarArvore` (ADR 0006). Os problemas saem com OPCAO_INVALIDA e
// entram no mesmo `Resultado` dos dados. Os ids do mapa `severidades` só são conferidos no card
// 19, que conhece as regras padrão; aqui, só o formato dele.
import { ehObjetoSimples } from "../datas/index.js";
import type { ProblemaNosDados } from "../erros/index.js";
import type { OpcoesDaArvore } from "../modelo/index.js";

const opcoesConhecidas: readonly (keyof OpcoesDaArvore)[] = [
  "nomes",
  "linhagem",
  "regras",
  "severidades",
  "toleranciaPorVoltaDe",
];
const severidadesValidas: readonly unknown[] = ["erro", "aviso", "desligada"];

const problema = (onde: string, mensagem: string): ProblemaNosDados => ({
  code: "OPCAO_INVALIDA",
  mensagem,
  onde,
});

/** Confere as opções e devolve todos os problemas. Sem opções, não há problema. */
export function conferirOpcoes(opcoes: unknown): ProblemaNosDados[] {
  if (opcoes === undefined) return [];
  if (!ehObjetoSimples(opcoes)) return [problema("opcoes", "As opções precisam ser um objeto.")];

  const problemas: ProblemaNosDados[] = [];
  for (const [campo, valor] of Object.entries(opcoes)) {
    if (valor !== undefined && !(opcoesConhecidas as readonly string[]).includes(campo)) {
      problemas.push(problema(`opcoes.${campo}`, `Opção desconhecida: ${campo}.`));
    }
  }

  const { nomes, linhagem, regras, severidades, toleranciaPorVoltaDe } = opcoes;
  for (const [campo, valor] of [
    ["nomes", nomes],
    ["linhagem", linhagem],
  ] as const) {
    if (valor !== undefined && typeof valor !== "function") {
      problemas.push(problema(`opcoes.${campo}`, `${campo} precisa ser uma função.`));
    }
  }
  if (regras !== undefined && !Array.isArray(regras)) {
    problemas.push(problema("opcoes.regras", "regras precisa ser uma lista de regras."));
  }
  if (severidades !== undefined) {
    if (ehObjetoSimples(severidades)) {
      for (const [id, severidade] of Object.entries(severidades)) {
        if (!severidadesValidas.includes(severidade)) {
          problemas.push(
            problema(
              `opcoes.severidades.${id}`,
              `Severidade desconhecida: use "erro", "aviso" ou "desligada".`,
            ),
          );
        }
      }
    } else {
      problemas.push(problema("opcoes.severidades", "severidades precisa ser um objeto."));
    }
  }
  if (
    toleranciaPorVoltaDe !== undefined &&
    (typeof toleranciaPorVoltaDe !== "number" ||
      !Number.isSafeInteger(toleranciaPorVoltaDe) ||
      toleranciaPorVoltaDe < 0)
  ) {
    problemas.push(
      problema(
        "opcoes.toleranciaPorVoltaDe",
        "toleranciaPorVoltaDe precisa ser um número inteiro de anos, 0 ou mais.",
      ),
    );
  }
  return problemas;
}
