import type { Filiacao, Pessoa } from "./dados.js";

/**
 * Escolhe, entre as filiações de uma pessoa, as que contam no cálculo (ADR 0006). A lib traz
 * `todasAsFiliacoes`, o padrão, e `soBiologicas`.
 */
export type Linhagem = (filiacoes: readonly Filiacao[]) => readonly Filiacao[];

/** Opções que mudam numa consulta de grafo. A linhagem é a única opção que muda por chamada. */
export interface OpcoesDeConsulta {
  readonly linhagem?: Linhagem;
}

/**
 * Um item de `ancestrais` e `descendentes` (ADR 0003). A `geracao` começa em 1 (pais ou filhos)
 * e é o grau na linha reta. Cada pessoa aparece uma vez só, na geração mais próxima.
 */
export interface PessoaNaGeracao {
  readonly pessoa: Pessoa;
  readonly geracao: number;
}
