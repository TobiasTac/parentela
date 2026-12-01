// Como os testes montam uma árvore até o `criarArvore` existir (card 9). É o único arquivo de
// tests/ que importa um módulo interno: os testes falam só com os tipos públicos, e no card 9 só
// esta função passa a chamar `criarArvore`.
import { expect } from "vitest";

import type { Arvore, CodigoDeErro, DadosDaArvore } from "../../src/index.js";
import { criarGrafo } from "../../src/grafo/index.js";
import { familia } from "../fixtures/familia.js";
import { codigoDoErro } from "./erros.js";

/** A parte da `Arvore` que já existe. Cresce a cada card até ser a `Arvore` inteira. */
export type ArvoreDeTeste = Pick<
  Arvore,
  | "pessoa"
  | "temPessoa"
  | "pessoas"
  | "adicionarPessoa"
  | "atualizarPessoa"
  | "removerPessoa"
  | "paraDados"
>;

/** Uma árvore nova com os dados (por padrão, a família de teste). */
export function montarArvore(dados: DadosDaArvore = familia): ArvoreDeTeste {
  return criarGrafo(dados);
}

/**
 * Teste de atomicidade (ADRs 0002 e 0005): a escrita lança e `paraDados()` fica igual. Devolve o
 * code, para o teste conferir.
 */
export function falhaSemMudar(arvore: ArvoreDeTeste, escrita: () => unknown): CodigoDeErro {
  const antes = arvore.paraDados();
  const code = codigoDoErro(escrita);
  expect(arvore.paraDados()).toStrictEqual(antes);
  return code;
}
