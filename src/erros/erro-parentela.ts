import type { CodigoDeErro } from "./codigos.js";

/**
 * O único erro que a Parentela lança (ADR 0005). Uma escrita que lança não muda nada na árvore.
 *
 * O contrato é o `code`; a mensagem é texto em português para quem programa e pode mudar a
 * qualquer momento. Um erro causado por outro guarda a origem em `cause`.
 *
 * @example
 * ```ts
 * try {
 *   arvore.adicionarPessoa(pessoa);
 * } catch (erro) {
 *   if (!(erro instanceof ErroParentela && erro.code === "ID_DUPLICADO")) throw erro;
 * }
 * ```
 */
export class ErroParentela extends Error {
  override readonly name = "ErroParentela";

  /** O código estável do erro. */
  readonly code: CodigoDeErro;

  constructor(code: CodigoDeErro, mensagem: string, opcoes?: ErrorOptions) {
    super(mensagem, opcoes);
    this.code = code;
  }
}
