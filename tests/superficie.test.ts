import { describe, expect, it } from "vitest";

import * as parentela from "../src/index.js";

describe("Superfície pública", () => {
  it("exporta só estes valores; o resto do contrato é tipo", () => {
    // Um valor novo no pacote precisa entrar aqui de propósito.
    expect(Object.keys(parentela).sort()).toEqual([
      "ErroParentela",
      "ano",
      "antesDe",
      "criarArvore",
      "criarExportador",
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
