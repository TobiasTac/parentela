// Como os testes montam uma árvore: pela porta de entrada da lib, como um app faria.
import { expect } from "vitest";

import { criarArvore } from "../../src/index.js";
import type {
  Arvore,
  CodigoDeErro,
  DadosDaArvore,
  ErroParentela,
  OpcoesDaArvore,
} from "../../src/index.js";
import { familia } from "../fixtures/familia.js";
import { erroDe } from "./erros.js";

/** A árvore dos testes é a `Arvore` pública. */
export type ArvoreDeTeste = Arvore;

/**
 * Uma árvore nova, criada por `criarArvore`. Dados com problema são um erro do próprio teste, então
 * a função lança com os problemas, em vez de devolver um `Resultado`.
 */
export function montarArvore(dados: DadosDaArvore = familia, opcoes?: OpcoesDaArvore): Arvore {
  const resultado = criarArvore(dados, opcoes);
  if (!resultado.ok) {
    throw new Error(`Dados de teste com problemas: ${JSON.stringify(resultado.problemas)}`);
  }
  return resultado.valor;
}

/** Uma árvore nova com a família de teste do docs/familia.md. */
export function familiaCarregada(opcoes?: OpcoesDaArvore): Arvore {
  const resultado = criarArvore(familia, opcoes);
  expect(resultado.ok, "a família de teste carrega sem problemas").toBe(true);
  if (!resultado.ok) throw new Error("A família de teste não carregou.");
  return resultado.valor;
}

/** Tudo o que se vê da árvore: os dados e, de cada pessoa, os genitores, os filhos e os cônjuges. */
export function retrato(arvore: ArvoreDeTeste): unknown {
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
