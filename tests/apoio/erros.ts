import { expect } from "vitest";

import { ErroParentela } from "../../src/index.js";
import type { CodigoDeErro } from "../../src/index.js";

/** Roda a ação, exige que ela lance um `ErroParentela` e devolve o code. */
export function codigoDoErro(acao: () => unknown): CodigoDeErro {
  try {
    acao();
  } catch (erro) {
    expect(erro).toBeInstanceOf(ErroParentela);
    return (erro as ErroParentela).code;
  }
  throw new Error("A ação deveria ter lançado um ErroParentela.");
}
