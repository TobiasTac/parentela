import { criarGrafo } from "../grafo/index.js";
import type { CriarArvore, DadosDaArvore, OpcoesDaArvore } from "../modelo/index.js";
import { conferirDados } from "./conferir-dados.js";
import { conferirOpcoes } from "./conferir-opcoes.js";
import { Fachada } from "./fachada.js";

/**
 * Monta a árvore a partir do JSON do app (ADRs 0002 e 0005). Recebe `unknown`, porque o dado vem
 * de fora, e confere tudo: os dados, em fases, e as opções. Nunca lança por dado ruim e nunca
 * devolve árvore pela metade: ou a árvore pronta, ou todos os problemas de uma vez.
 *
 * @example
 * ```ts
 * const resultado = criarArvore(JSON.parse(texto), { linhagem: soBiologicas });
 * if (!resultado.ok) {
 *   for (const p of resultado.problemas) console.error(p.onde, p.code, p.mensagem);
 *   return;
 * }
 * const arvore = resultado.valor;
 * arvore.parentesco(lucas, rosa)?.nome; // "bisavó"
 * ```
 */
export const criarArvore: CriarArvore = (dados, opcoes) => {
  const problemas = [...conferirDados(dados), ...conferirOpcoes(opcoes)];
  if (problemas.length > 0) return { ok: false, problemas: Object.freeze(problemas) };
  return {
    ok: true,
    // Os dados passaram em todas as fases: têm o formato de `DadosDaArvore`
    valor: new Fachada(criarGrafo(dados as DadosDaArvore), opcoes ?? ({} satisfies OpcoesDaArvore)),
  };
};
