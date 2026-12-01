// Como os testes montam uma árvore até o `criarArvore` existir (card 9). É o único arquivo de
// tests/ que importa um módulo interno: os testes falam só com os tipos públicos, e no card 9 só
// esta função passa a chamar `criarArvore`.
import { expect } from "vitest";

import type { Arvore, CodigoDeErro, DadosDaArvore, ErroParentela } from "../../src/index.js";
import { criarGrafo } from "../../src/grafo/index.js";
import { familia } from "../fixtures/familia.js";
import { erroDe } from "./erros.js";

/** A parte da `Arvore` que já existe. Cresce a cada card até ser a `Arvore` inteira. */
export type ArvoreDeTeste = Pick<
  Arvore,
  | "pessoa"
  | "temPessoa"
  | "pessoas"
  | "filiacoes"
  | "uniao"
  | "unioes"
  | "genitores"
  | "filhos"
  | "conjuges"
  | "adicionarPessoa"
  | "atualizarPessoa"
  | "removerPessoa"
  | "adicionarFiliacao"
  | "atualizarFiliacao"
  | "removerFiliacao"
  | "adicionarUniao"
  | "atualizarUniao"
  | "removerUniao"
  | "paraDados"
>;

/** Uma árvore nova com os dados. */
export function montarArvore(dados: DadosDaArvore = familia): ArvoreDeTeste {
  return criarGrafo(dados);
}

/** Uma árvore nova com a família de teste do docs/familia.md. */
export function familiaCarregada(): ArvoreDeTeste {
  return montarArvore(familia);
}

/** Tudo o que se vê da árvore: os dados e, de cada pessoa, os genitores, os filhos e os cônjuges. */
function retrato(arvore: ArvoreDeTeste): unknown {
  return {
    dados: arvore.paraDados(),
    vinculos: arvore.pessoas().map(({ id }) => ({
      id,
      genitores: arvore.genitores(id).map((pessoa) => pessoa.id),
      filhos: arvore.filhos(id).map((pessoa) => pessoa.id),
      conjuges: arvore.conjuges(id).map((pessoa) => pessoa.id),
    })),
  };
}

/**
 * Teste de atomicidade (ADRs 0002 e 0005): a escrita lança e nada muda, nem os dados nem os
 * genitores, filhos e cônjuges de ninguém. Os índices ficam conferidos junto, e não só a lista. Devolve o
 * erro, para o teste conferir o code e os detalhes.
 */
export function erroSemMudar(arvore: ArvoreDeTeste, escrita: () => unknown): ErroParentela {
  const antes = retrato(arvore);
  const erro = erroDe(escrita);
  expect(retrato(arvore)).toStrictEqual(antes);
  return erro;
}

/** O mesmo que `erroSemMudar`, devolvendo só o code. */
export function falhaSemMudar(arvore: ArvoreDeTeste, escrita: () => unknown): CodigoDeErro {
  return erroSemMudar(arvore, escrita).code;
}
