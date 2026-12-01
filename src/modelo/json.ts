/**
 * Um valor que sobrevive à ida e volta em JSON: texto, número, booleano, `null`, lista ou objeto.
 * É o tipo dos valores de `extras` (ADR 0004). Recusa `Date`, `undefined` e funções.
 */
export type Json =
  string | number | boolean | null | readonly Json[] | { readonly [chave: string]: Json };
