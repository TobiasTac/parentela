// A conferência das opções de `criarArvore` (ADR 0006). Os problemas saem com OPCAO_INVALIDA e
// entram no mesmo `Resultado` dos dados.
import { ehObjetoSimples } from "../datas/index.js";
import type { ProblemaNosDados } from "../erros/index.js";
import type { OpcoesDaArvore } from "../modelo/index.js";
import { IDS_DAS_REGRAS_PADRAO } from "../validacao/index.js";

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
  const idsConhecidos = new Set<string>(IDS_DAS_REGRAS_PADRAO);
  const idsDoApp = new Set<string>();
  if (Array.isArray(regras)) {
    for (const [indice, regra] of (regras as unknown[]).entries()) {
      const onde = `opcoes.regras[${String(indice)}]`;
      if (typeof regra !== "object" || regra === null) {
        problemas.push(problema(onde, "A regra precisa ser um objeto."));
        continue;
      }
      const campos = regra as Record<string, unknown>;
      if (typeof campos.id !== "string" || campos.id.trim().length === 0) {
        problemas.push(problema(`${onde}.id`, "O id da regra precisa ser um texto não vazio."));
      } else {
        if (idsDoApp.has(campos.id)) {
          problemas.push(problema(`${onde}.id`, `Id de regra repetido: ${campos.id}.`));
        }
        idsDoApp.add(campos.id);
        idsConhecidos.add(campos.id);
      }
      if (campos.severidadePadrao !== "erro" && campos.severidadePadrao !== "aviso") {
        problemas.push(problema(`${onde}.severidadePadrao`, 'Use "erro" ou "aviso".'));
      }
      if (typeof campos.verificar !== "function") {
        problemas.push(problema(`${onde}.verificar`, "verificar precisa ser uma função."));
      }
    }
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
        } else if (!idsConhecidos.has(id)) {
          problemas.push(problema(`opcoes.severidades.${id}`, `Regra desconhecida: ${id}.`));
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
