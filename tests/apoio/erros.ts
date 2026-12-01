import { expect } from "vitest";

import { ErroParentela } from "../../src/index.js";
import type { CodigoDeErro } from "../../src/index.js";

/** Roda a ação, exige que ela lance um `ErroParentela` e devolve o erro. */
export function erroDe(acao: () => unknown): ErroParentela {
  try {
    acao();
  } catch (erro) {
    expect(erro).toBeInstanceOf(ErroParentela);
    return erro as ErroParentela;
  }
  throw new Error("A ação deveria ter lançado um ErroParentela.");
}

/** Roda a ação, exige que ela lance um `ErroParentela` e devolve o code. */
export function codigoDoErro(acao: () => unknown): CodigoDeErro {
  return erroDe(acao).code;
}
