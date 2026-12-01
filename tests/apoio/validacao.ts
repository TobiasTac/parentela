import type { ArvoreSoLeitura, DadosDaArvore } from "../../src/index.js";
import { familia } from "../fixtures/familia.js";
import { montarArvore, retrato } from "./arvore.js";

/** Uma árvore criada por `criarArvore`, com um retrato para conferir que nada mudou. */
export function familiaParaValidacao(dados: DadosDaArvore = familia): {
  readonly arvore: ArvoreSoLeitura;
  readonly retrato: () => unknown;
} {
  const arvore = montarArvore(dados);
  return { arvore, retrato: () => retrato(arvore) };
}
