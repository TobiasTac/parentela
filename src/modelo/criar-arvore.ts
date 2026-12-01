import type { Resultado } from "../erros/index.js";
import type { Arvore } from "./arvore.js";
import type { OpcoesDaArvore } from "./extensao.js";

/**
 * A assinatura de `criarArvore` (ADR 0005). Só o tipo é interno: a implementação, em
 * `src/arvore/`, é `export const criarArvore: CriarArvore = ...`, para o compilador conferir que
 * ela segue o contrato.
 *
 * Recebe `unknown` porque o JSON vem de fora: a lib confere tudo e devolve a árvore ou todos os
 * problemas de uma vez.
 */
export type CriarArvore = (dados: unknown, opcoes?: OpcoesDaArvore) => Resultado<Arvore>;
