import { describe, expect, it } from "vitest";

import type { Achado, RegraDeValidacao, Severidade } from "../../src/index.js";
import { validarArvore } from "../../src/validacao/index.js";
import { erroDe } from "../apoio/erros.js";
import { familiaParaValidacao } from "../apoio/validacao.js";
import { p } from "../fixtures/familia.js";

describe("motor de validação", () => {
  it("devolve uma lista nova e vazia sem regras", () => {
    const { arvore } = familiaParaValidacao();
    const primeiro = validarArvore(arvore, {});
    expect(primeiro).toEqual([]);
    expect(validarArvore(arvore, {})).not.toBe(primeiro);
  });

  it("transforma achados sem mudar a mensagem, as pessoas ou a árvore", () => {
    const { arvore, retrato } = familiaParaValidacao();
    const antes = retrato();
    const achados: readonly Achado[] = Object.freeze([
      Object.freeze({
        mensagem: "Conferir esta família",
        pessoas: Object.freeze([p.lucas, p.rosa]),
      }),
    ]);
    const regra: RegraDeValidacao = {
      id: "conferencia",
      severidadePadrao: "erro",
      verificar(leitura) {
        expect(leitura).toBe(arvore);
        expect(leitura.pessoas()).toHaveLength(18);
        expect(leitura.filiacoes()).toHaveLength(20);
        expect(leitura.unioes()).toHaveLength(7);
        expect(leitura.descendeDe(p.lucas, p.rosa)).toBe(true);
        expect(leitura.parentesco(p.lucas, p.rosa)?.nome).toBe("bisavó");
        return achados;
      },
    };
    const resultado = validarArvore(arvore, { regras: [regra], toleranciaPorVoltaDe: 1 });
    expect(resultado).toEqual([
      {
        regra: "conferencia",
        severidade: "erro",
        mensagem: "Conferir esta família",
        pessoas: [p.lucas, p.rosa],
      },
    ]);
    expect(resultado[0]?.pessoas).not.toBe(achados[0]?.pessoas);
    expect(retrato()).toStrictEqual(antes);
  });

  it.each([
    ["erro", "aviso"],
    ["aviso", "erro"],
  ] as const)("usa a severidade configurada %s → %s", (padrao, configurada) => {
    const { arvore } = familiaParaValidacao();
    const regra: RegraDeValidacao = {
      id: "configurada",
      severidadePadrao: padrao,
      verificar: () => [{ mensagem: "Achado", pessoas: [p.ana] }],
    };
    expect(
      validarArvore(arvore, {
        regras: [regra],
        severidades: { configurada },
      })[0]?.severidade,
    ).toBe(configurada);
  });

  it("nem chama uma regra desligada", () => {
    const { arvore } = familiaParaValidacao();
    let chamadas = 0;
    const regra: RegraDeValidacao = {
      id: "desligavel",
      severidadePadrao: "erro",
      verificar() {
        chamadas++;
        throw new Error("Esta regra está desligada");
      },
    };
    expect(
      validarArvore(arvore, {
        regras: [regra],
        severidades: { desligavel: "desligada" },
      }),
    ).toEqual([]);
    expect(chamadas).toBe(0);
  });

  it.each([
    ["erro", true, "aviso"],
    ["aviso", true, "aviso"],
    ["erro", false, "erro"],
  ] satisfies [Severidade, boolean, Severidade][])(
    "trata severidade %s e incerto %s como %s",
    (severidadePadrao, incerto, esperada) => {
      const { arvore } = familiaParaValidacao();
      const regra: RegraDeValidacao = {
        id: "incerteza",
        severidadePadrao,
        verificar: () => [
          {
            mensagem: "Mensagem escrita pela regra",
            pessoas: [p.rosa],
            ...(incerto ? { incerto: true } : {}),
          },
        ],
      };
      expect(validarArvore(arvore, { regras: [regra] })[0]).toEqual({
        regra: "incerteza",
        severidade: esperada,
        mensagem: "Mensagem escrita pela regra",
        pessoas: [p.rosa],
      });
    },
  );

  it("ordena por regra e primeira pessoa e preserva os empates entre chamadas", () => {
    const { arvore } = familiaParaValidacao();
    const achados: readonly Achado[] = [
      { mensagem: "Rosa", pessoas: [p.rosa, p.ana] },
      { mensagem: "Ana primeiro", pessoas: [p.ana, p.rosa] },
      { mensagem: "Sem pessoa", pessoas: [] },
      { mensagem: "Ana segundo", pessoas: [p.ana] },
    ];
    const regras: readonly RegraDeValidacao[] = ["b_regra", "a_regra"].map((id) => ({
      id,
      severidadePadrao: "aviso",
      verificar: () => achados,
    }));
    const primeiro = validarArvore(arvore, { regras });
    expect(primeiro.map(({ regra, mensagem }) => [regra, mensagem])).toEqual([
      ["a_regra", "Sem pessoa"],
      ["a_regra", "Ana primeiro"],
      ["a_regra", "Ana segundo"],
      ["a_regra", "Rosa"],
      ["b_regra", "Sem pessoa"],
      ["b_regra", "Ana primeiro"],
      ["b_regra", "Ana segundo"],
      ["b_regra", "Rosa"],
    ]);
    expect(validarArvore(arvore, { regras })).toStrictEqual(primeiro);
    expect(achados.map(({ mensagem }) => mensagem)).toEqual([
      "Rosa",
      "Ana primeiro",
      "Sem pessoa",
      "Ana segundo",
    ]);
  });

  it.each([new Error("Falha original"), "falha em texto", null])(
    "envolve qualquer falha em REGRA_FALHOU preservando cause",
    (original) => {
      const { arvore, retrato } = familiaParaValidacao();
      const antes = retrato();
      const regra: RegraDeValidacao = {
        id: "regra_que_falha",
        severidadePadrao: "erro",
        verificar() {
          // O contrato também deve preservar exceções lançadas como valores primitivos.
          // eslint-disable-next-line @typescript-eslint/only-throw-error
          throw original;
        },
      };
      const erro = erroDe(() => validarArvore(arvore, { regras: [regra] }));
      expect(erro.code).toBe("REGRA_FALHOU");
      expect(erro.message).toContain(regra.id);
      expect(erro.cause).toBe(original);
      expect(retrato()).toStrictEqual(antes);
    },
  );
});
