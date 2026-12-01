import type { CodigoDeErro } from "./codigos.js";

/**
 * Um problema nos dados que chegam de fora (ADR 0005). Quer dizer que a árvore não foi criada.
 * Os problemas de uma árvore que existe são `ProblemaDeValidacao`.
 */
export interface ProblemaNosDados {
  readonly code: CodigoDeErro;
  readonly mensagem: string;
  /** O lugar no dado, como texto: `"pessoas[3].nascimento.mes"`. */
  readonly onde: string;
}

/**
 * O resultado de uma operação que recebe dados de fora: o valor, ou todos os problemas de uma vez.
 * Nunca há valor pela metade.
 */
export type Resultado<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly problemas: readonly ProblemaNosDados[] };
