import { describe, expect, expectTypeOf, it } from "vitest";

import { ErroParentela } from "../../src/index.js";
import type { CodigoDeErro, DetalhesDoErro } from "../../src/index.js";

describe("ErroParentela", () => {
  it("é um Error e um ErroParentela", () => {
    const erro = new ErroParentela("CICLO", "Lucas não pode ser genitor de Maria");

    expect(erro).toBeInstanceOf(Error);
    expect(erro).toBeInstanceOf(ErroParentela);
  });

  it("guarda o nome, o código e a mensagem", () => {
    const erro = new ErroParentela("ID_DUPLICADO", "Já existe uma pessoa com o id lucas");

    expect(erro.name).toBe("ErroParentela");
    expect(erro.code).toBe("ID_DUPLICADO");
    expect(erro.message).toBe("Já existe uma pessoa com o id lucas");
  });

  it("guarda a origem em cause quando um erro é causado por outro", () => {
    const origem = new TypeError("a regra leu undefined");
    const erro = new ErroParentela("REGRA_FALHOU", "A regra consanguinidade lançou um erro", {
      cause: origem,
    });

    expect(erro.cause).toBe(origem);
  });

  it("não tem cause quando não foi causado por outro erro", () => {
    expect(new ErroParentela("CICLO", "ciclo").cause).toBeUndefined();
  });

  it("guarda os detalhes do código, quando há", () => {
    const erro = new ErroParentela("CICLO", "Lucas descende de Maria", {
      detalhes: { caminho: ["maria", "lucas"] },
    });

    expect(erro.detalhes).toStrictEqual({ caminho: ["maria", "lucas"] });
  });

  it("deixa detalhes ausente, e não undefined, quando não há (ADR 0004)", () => {
    expect("detalhes" in new ErroParentela("ID_DUPLICADO", "lucas repetido")).toBe(false);
  });

  it("tipa os detalhes do CICLO com o caminho", () => {
    expectTypeOf<DetalhesDoErro["CICLO"]>().toEqualTypeOf<{
      readonly caminho: readonly string[];
    }>();
    expectTypeOf<NonNullable<ErroParentela["detalhes"]>>().toHaveProperty("caminho");
  });

  it("tipa o code como CodigoDeErro, e não como string", () => {
    expectTypeOf<ErroParentela["code"]>().toEqualTypeOf<CodigoDeErro>();
    expectTypeOf<string>().not.toExtend<CodigoDeErro>();
  });
});

describe("CodigoDeErro", () => {
  it("tem exatamente os 11 códigos do ADR 0005", () => {
    // O objeto só compila se tiver todos os códigos e nenhum a mais: um código novo ou removido
    // quebra este teste no `npm run typecheck`.
    const codigos: Record<CodigoDeErro, true> = {
      ID_DUPLICADO: true,
      PESSOA_NAO_ENCONTRADA: true,
      UNIAO_NAO_ENCONTRADA: true,
      FILIACAO_NAO_ENCONTRADA: true,
      CICLO: true,
      FILIACAO_DUPLICADA: true,
      CONJUGES_IGUAIS: true,
      PESSOA_COM_VINCULOS: true,
      DADO_INVALIDO: true,
      OPCAO_INVALIDA: true,
      REGRA_FALHOU: true,
    };

    expect(Object.keys(codigos)).toHaveLength(11);
  });
});
