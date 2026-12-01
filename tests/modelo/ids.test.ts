import { describe, expect, expectTypeOf, it } from "vitest";

import { idPessoa, idUniao } from "../../src/index.js";
import type { IdPessoa, IdUniao } from "../../src/index.js";

describe("idPessoa e idUniao", () => {
  it("devolvem o mesmo texto em execução", () => {
    expect(idPessoa("rosa")).toBe("rosa");
    expect(idUniao("joao-marta")).toBe("joao-marta");
  });

  it("não conferem nada: o id vazio só é recusado ao entrar na árvore (ADR 0004)", () => {
    expect(idPessoa("")).toBe("");
    expect(idUniao("")).toBe("");
  });

  it("devolvem ids marcados", () => {
    expectTypeOf(idPessoa("rosa")).toEqualTypeOf<IdPessoa>();
    expectTypeOf(idUniao("joao-marta")).toEqualTypeOf<IdUniao>();
  });

  it("não aceitam um id no lugar do outro, nem texto solto", () => {
    expectTypeOf<IdUniao>().not.toExtend<IdPessoa>();
    expectTypeOf<IdPessoa>().not.toExtend<IdUniao>();
    expectTypeOf<string>().not.toExtend<IdPessoa>();
    expectTypeOf<"rosa">().not.toExtend<IdPessoa>();
  });

  it("continuam servindo onde se espera um texto", () => {
    expectTypeOf<IdPessoa>().toExtend<string>();
    expectTypeOf<IdUniao>().toExtend<string>();
  });
});
