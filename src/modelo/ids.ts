declare const marca: unique symbol;

/**
 * Id de uma pessoa. É um texto marcado, para o compilador recusar um `IdUniao` ou um texto solto
 * no lugar dele (ADR 0004). Crie com {@link idPessoa}.
 */
export type IdPessoa = string & { readonly [marca]: "IdPessoa" };

/** Id de uma união. Crie com {@link idUniao}. */
export type IdUniao = string & { readonly [marca]: "IdUniao" };

/**
 * Marca um texto como id de pessoa.
 *
 * Não confere nada: um id vazio é recusado com `DADO_INVALIDO` quando entra na árvore, por
 * `criarArvore` ou por uma escrita (ADR 0004).
 *
 * @example
 * ```ts
 * const rosa = idPessoa("rosa");
 * ```
 */
export function idPessoa(texto: string): IdPessoa {
  return texto as IdPessoa;
}

/**
 * Marca um texto como id de união.
 *
 * Não confere nada: um id vazio é recusado com `DADO_INVALIDO` quando entra na árvore, por
 * `criarArvore` ou por uma escrita (ADR 0004).
 */
export function idUniao(texto: string): IdUniao {
  return texto as IdUniao;
}
