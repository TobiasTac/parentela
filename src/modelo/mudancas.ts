/** Os campos que `T` declara como opcionais (`campo?:`). */
type CamposOpcionais<T> = {
  [Campo in keyof T]-?: object extends Pick<T, Campo> ? Campo : never;
}[keyof T];

/**
 * O que uma atualização recebe: só o que muda (ADR 0003).
 *
 * - Campo ausente fica como está.
 * - Campo com `undefined` explícito é apagado. Só vale para campos opcionais: um campo
 *   obrigatório pode mudar, mas não pode ser apagado.
 * - O `id` nunca muda, porque as filiações e as uniões apontam para ele.
 *
 * @example
 * ```ts
 * arvore.atualizarUniao(joaoMarta, { fim: undefined }); // tira o fim cadastrado por engano
 * ```
 */
export type Mudancas<T> = {
  readonly [Campo in Exclude<keyof T, "id">]?: Campo extends CamposOpcionais<T>
    ? T[Campo] | undefined
    : T[Campo];
};
