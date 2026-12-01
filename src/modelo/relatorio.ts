import type { IdPessoa } from "./ids.js";

/** A gravidade de um problema de validação. Nada no relatório bloqueia a árvore (ADR 0005). */
export type Severidade = "erro" | "aviso";

/** O que uma regra de validação encontra. A lib o transforma em `ProblemaDeValidacao`. */
export interface Achado {
  readonly mensagem: string;
  readonly pessoas: readonly IdPessoa[];
  /** `true` quando o achado é possível, e não certo, como numa comparação de datas que dá talvez. */
  readonly incerto?: boolean;
}

/**
 * Algo estranho numa árvore que existe, apontado por `validar()` (ADR 0005). Os problemas dos
 * dados que impedem a árvore de existir são `ProblemaNosDados`.
 */
export interface ProblemaDeValidacao {
  /** O id da regra que encontrou o problema. */
  readonly regra: string;
  readonly severidade: Severidade;
  readonly mensagem: string;
  readonly pessoas: readonly IdPessoa[];
}
