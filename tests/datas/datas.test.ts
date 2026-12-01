import { describe, expect, it } from "vitest";

import { ano, antesDe, depoisDe, entre, porVoltaDe, vemAntesDe } from "../../src/index.js";
import type { DataIncerta, Pessoa, RespostaIncerta } from "../../src/index.js";
import { codigoDoErro } from "../apoio/erros.js";
import { familia } from "../fixtures/familia.js";

const nascimentoDe = (nome: string): DataIncerta => {
  const pessoa: Pessoa | undefined = familia.pessoas.find((item) => item.id === nome);
  const data = pessoa?.nascimento;
  if (data === undefined) throw new Error(`${nome} não tem nascimento na família`);
  return data;
};

describe("atalhos", () => {
  it.each<[DataIncerta, DataIncerta]>([
    [ano(1952), { tipo: "em", ano: 1952 }],
    [ano(1952, 5), { tipo: "em", ano: 1952, mes: 5 }],
    [ano(1952, 5, 12), { tipo: "em", ano: 1952, mes: 5, dia: 12 }],
    [porVoltaDe(1930), { tipo: "por_volta_de", ano: 1930 }],
    [entre(1925, 1935), { tipo: "entre", de: 1925, ate: 1935 }],
    [antesDe(1950), { tipo: "antes_de", ano: 1950 }],
    [depoisDe(1950), { tipo: "depois_de", ano: 1950 }],
  ])("%o é o literal %o, sem campos a mais", (atalho, literal) => {
    expect(atalho).toStrictEqual(literal);
  });
});

describe("vemAntesDe", () => {
  describe("critério de pronto, com a Rosa (c. 1930)", () => {
    const rosa = nascimentoDe("rosa");

    it("Rosa nasceu antes de Francisca (1952)", () => {
      expect(vemAntesDe(rosa, nascimentoDe("francisca"))).toBe("sim");
    });

    it("contra 1932 dá talvez: c. 1930 vai de 1925 a 1935", () => {
      expect(vemAntesDe(rosa, ano(1932))).toBe("talvez");
    });
  });

  describe("a margem padrão do por volta de é 5 anos (ADR 0006)", () => {
    it.each<[number, RespostaIncerta]>([
      [1924, "nao"],
      [1925, "talvez"],
      [1935, "talvez"],
      [1936, "sim"],
    ])("c. 1930 vem antes de %i? %s", (outro, esperado) => {
      expect(vemAntesDe(porVoltaDe(1930), ano(outro))).toBe(esperado);
    });
  });

  describe("o app troca a margem", () => {
    it("com 1 ano, como o rebanho, c. 1930 vem antes de 1932", () => {
      expect(vemAntesDe(porVoltaDe(1930), ano(1932), { toleranciaPorVoltaDe: 1 })).toBe("sim");
    });

    it("com 0, c. 1930 vale como 1930", () => {
      const opcoes = { toleranciaPorVoltaDe: 0 };
      expect(vemAntesDe(porVoltaDe(1930), ano(1931), opcoes)).toBe("sim");
      expect(vemAntesDe(porVoltaDe(1930), ano(1930), opcoes)).toBe("talvez");
    });

    it.each([-1, 1.5, Number.NaN, Infinity])("recusa a margem %s com OPCAO_INVALIDA", (margem) => {
      expect(
        codigoDoErro(() =>
          vemAntesDe(porVoltaDe(1930), ano(1932), { toleranciaPorVoltaDe: margem }),
        ),
      ).toBe("OPCAO_INVALIDA");
    });
  });

  describe("o antes é estrito: a mesma data não vem antes dela mesma", () => {
    it("o mesmo dia dá não: um bebê que nasce e morre no mesmo dia não gera aviso", () => {
      const nascimento = ano(1950, 3, 10);
      const falecimento = ano(1950, 3, 10);
      expect(vemAntesDe(falecimento, nascimento)).toBe("nao");
    });

    it("um genitor nascido no mesmo dia do filho não vem antes dele, e vira erro", () => {
      expect(vemAntesDe(ano(1950, 3, 10), ano(1950, 3, 10))).toBe("nao");
    });

    it.each<[string, DataIncerta]>([
      ["o mesmo ano, sem mês", ano(1952)],
      ["o mesmo mês, sem dia", ano(1952, 5)],
      ["o mesmo c.", porVoltaDe(1930)],
      ["o mesmo entre", entre(1925, 1935)],
    ])("%s dá talvez: podem ser dias diferentes", (_, data) => {
      expect(vemAntesDe(data, data)).toBe("talvez");
    });
  });

  describe("cada forma vira um intervalo de dias", () => {
    it.each<[string, DataIncerta, DataIncerta, RespostaIncerta]>([
      ["anos diferentes", ano(1950), ano(1952), "sim"],
      ["anos diferentes, ao contrário", ano(1952), ano(1950), "nao"],
      ["meses diferentes", ano(1952, 5, 12), ano(1952, 6), "sim"],
      ["dias diferentes", ano(1952, 5, 12), ano(1952, 5, 13), "sim"],
      ["o ano contra um mês dentro dele", ano(1952), ano(1952, 6), "talvez"],
      ["o mês contra um dia dentro dele", ano(1952, 6), ano(1952, 6, 30), "talvez"],
      ["o primeiro dia do mês contra o mês", ano(1952, 6, 1), ano(1952, 6), "talvez"],
      ["o mês contra o primeiro dia dele", ano(1952, 6), ano(1952, 6, 1), "nao"],
      ["o último dia de fevereiro contra fevereiro", ano(1950, 2, 28), ano(1950, 2), "nao"],
      ["o último dia de fevereiro bissexto", ano(1952, 2, 29), ano(1952, 2), "nao"],
      ["o dia 28 de fevereiro bissexto", ano(1952, 2, 28), ano(1952, 2), "talvez"],
      ["o último dia do ano contra o ano", ano(1952, 12, 31), ano(1952), "nao"],
      ["entre, com a ponta de cima incluída", entre(1925, 1935), ano(1935), "talvez"],
      ["entre, logo depois da ponta", entre(1925, 1935), ano(1936), "sim"],
      ["entre contra c.", entre(1940, 1945), porVoltaDe(1930), "nao"],
      ["antes de 1950 contra 1950: inclui o ano", antesDe(1950), ano(1950), "talvez"],
      ["antes de 1950 contra 1951", antesDe(1950), ano(1951), "sim"],
      ["1950 contra depois de 1950: inclui o ano", ano(1950), depoisDe(1950), "talvez"],
      ["1949 contra depois de 1950", ano(1949), depoisDe(1950), "sim"],
      ["depois de 1950 contra 1950", depoisDe(1950), ano(1950), "talvez"],
      ["depois de 1950 contra 1949", depoisDe(1950), ano(1949), "nao"],
      ["antes contra antes", antesDe(1950), antesDe(1900), "talvez"],
      ["antes contra depois, sem sobrepor", antesDe(1950), depoisDe(1951), "sim"],
      ["antes contra depois, no mesmo ano", antesDe(1950), depoisDe(1950), "talvez"],
      ["depois contra antes, sem sobrepor", depoisDe(1951), antesDe(1950), "nao"],
      ["anos antes de Cristo", ano(-10), ano(5), "sim"],
    ])("%s: %o vem antes de %o? %s", (_, a, b, esperado) => {
      expect(vemAntesDe(a, b)).toBe(esperado);
    });

    it("se a vem com certeza antes de b, b com certeza não vem antes de a", () => {
      const datas = [
        ano(1952),
        ano(1952, 5),
        ano(1952, 5, 12),
        porVoltaDe(1930),
        entre(1925, 1935),
        antesDe(1950),
        depoisDe(1950),
      ];
      for (const a of datas) {
        for (const b of datas) {
          if (vemAntesDe(a, b) === "sim") {
            expect(vemAntesDe(b, a), `${JSON.stringify(b)} antes de ${JSON.stringify(a)}`).toBe(
              "nao",
            );
          }
        }
      }
    });
  });

  it.each<[string, unknown]>([
    ["mês 13", { tipo: "em", ano: 1952, mes: 13 }],
    ["forma desconhecida", { tipo: "c.", ano: 1930 }],
    ["entre invertido", { tipo: "entre", de: 1935, ate: 1925 }],
  ])("recusa %s com DADO_INVALIDO", (_, data) => {
    expect(codigoDoErro(() => vemAntesDe(data as DataIncerta, ano(1950)))).toBe("DADO_INVALIDO");
    expect(codigoDoErro(() => vemAntesDe(ano(1950), data as DataIncerta))).toBe("DADO_INVALIDO");
  });
});
