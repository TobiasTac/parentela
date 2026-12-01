import type { CodigoDeErro } from "./codigos.js";
import type { DetalhesDoErro } from "./detalhes.js";

/** As opções do erro: a origem em `cause`, como em `Error`, e os detalhes do código. */
export interface OpcoesDoErro extends ErrorOptions {
  readonly detalhes?: DetalhesDoErro[keyof DetalhesDoErro];
}

/**
 * O único erro que a Parentela lança (ADR 0005). Uma escrita que lança não muda nada na árvore.
 *
 * O contrato é o `code` e, nos códigos que têm, os `detalhes`; a mensagem é texto em português para
 * quem programa e pode mudar a qualquer momento. Um erro causado por outro guarda a origem em
 * `cause`.
 *
 * @example
 * ```ts
 * try {
 *   arvore.adicionarFiliacao({ genitor: lucas, filho: maria, tipo: "biologica" });
 * } catch (erro) {
 *   if (!(erro instanceof ErroParentela && erro.code === "CICLO")) throw erro;
 *   destacar(erro.detalhes?.caminho); // ["maria", "lucas"]
 * }
 * ```
 */
export class ErroParentela extends Error {
  override readonly name = "ErroParentela";

  /** O código estável do erro. */
  readonly code: CodigoDeErro;

  /**
   * Os dados do erro, nos códigos que têm (`DetalhesDoErro`). Confira o `code` antes de ler.
   * Ausente nos outros códigos.
   */
  // `declare` não cria o campo quando não há detalhes: ele fica ausente, e não `undefined`.
  declare readonly detalhes?: DetalhesDoErro[keyof DetalhesDoErro];

  constructor(code: CodigoDeErro, mensagem: string, opcoes?: OpcoesDoErro) {
    super(mensagem, opcoes);
    this.code = code;
    if (opcoes?.detalhes !== undefined) this.detalhes = opcoes.detalhes;
  }
}
