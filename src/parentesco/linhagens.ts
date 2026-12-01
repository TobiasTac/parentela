import type { Filiacao, Linhagem } from "../modelo/index.js";

/**
 * Conta todos os vínculos de filiação no parentesco: biológicos, adotivos e socioafetivos.
 * É a estratégia padrão da árvore (ADR 0006).
 */
export const todasAsFiliacoes: Linhagem = (filiacoes: readonly Filiacao[]) => filiacoes;

/** Conta somente os vínculos biológicos no parentesco, por exemplo no rebanho (ADR 0006). */
export const soBiologicas: Linhagem = (filiacoes: readonly Filiacao[]) =>
  filiacoes.filter((filiacao) => filiacao.tipo === "biologica");
