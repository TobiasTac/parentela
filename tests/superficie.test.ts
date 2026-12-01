import { describe, expect, it } from "vitest";

import * as parentela from "../src/index.js";

describe("Superfície pública", () => {
  it("exporta só estes valores; o resto do contrato é tipo", () => {
    // `CriarArvore` é combinado interno até o card 9, e nenhuma função falsa fica pública.
    // Um valor novo no pacote precisa entrar aqui de propósito.
    expect(Object.keys(parentela).sort()).toEqual([
      "ErroParentela",
      "ano",
      "antesDe",
      "depoisDe",
      "entre",
      "idPessoa",
      "idUniao",
      "porVoltaDe",
      "ptBR",
      "soBiologicas",
      "todasAsFiliacoes",
      "vemAntesDe",
    ]);
  });
});
