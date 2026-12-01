import { describe, expect, it } from "vitest";

import { ano, antesDe, compararDatas, depoisDe, entre, porVoltaDe } from "../../src/index.js";
import type { ComparacaoDeDatas, DataIncerta, Pessoa } from "../../src/index.js";
import { codigoDoErro } from "../apoio/erros.js";
import { familia } from "../fixtures/familia.js";

const nascimentoDe = (nome: string): DataIncerta => {
  const pessoa: Pessoa | undefined = familia.pessoas.find((item) => item.id === nome);
  const data = pessoa?.nascimento;
  if (data === undefined) throw new Error(`${nome} não tem nascimento na família`);
  return data;
};

const inverso: Record<ComparacaoDeDatas, ComparacaoDeDatas> = {
  antes: "depois",
  depois: "antes",
  talvez: "talvez",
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

describe("compararDatas", () => {
  describe("critério de pronto, com a Rosa (c. 1930)", () => {
    const rosa = nascimentoDe("rosa");

    it("Rosa nasceu antes de Francisca (1952)", () => {
      expect(compararDatas(rosa, nascimentoDe("francisca"))).toBe("antes");
    });

    it("contra 1932 dá talvez: c. 1930 vai de 1925 a 1935", () => {
      expect(compararDatas(rosa, ano(1932))).toBe("talvez");
    });
  });

  describe("a margem padrão do por volta de é 5 anos (ADR 0006)", () => {
    it.each<[number, ComparacaoDeDatas]>([
      [1924, "depois"],
      [1925, "talvez"],
      [1935, "talvez"],
      [1936, "antes"],
    ])("c. 1930 contra %i dá %s", (outro, esperado) => {
      expect(compararDatas(porVoltaDe(1930), ano(outro))).toBe(esperado);
    });
  });

  describe("o app troca a margem", () => {
    it("com 1 ano, como o rebanho, c. 1930 contra 1932 dá antes", () => {
      expect(compararDatas(porVoltaDe(1930), ano(1932), { toleranciaPorVoltaDe: 1 })).toBe("antes");
    });

    it("com 0, c. 1930 vale como 1930", () => {
      const opcoes = { toleranciaPorVoltaDe: 0 };
      expect(compararDatas(porVoltaDe(1930), ano(1931), opcoes)).toBe("antes");
      expect(compararDatas(porVoltaDe(1930), ano(1930), opcoes)).toBe("talvez");
    });

    it.each([-1, 1.5, Number.NaN, Infinity])("recusa a margem %s com OPCAO_INVALIDA", (margem) => {
      expect(
        codigoDoErro(() =>
          compararDatas(porVoltaDe(1930), ano(1932), { toleranciaPorVoltaDe: margem }),
        ),
      ).toBe("OPCAO_INVALIDA");
    });
  });

  describe("cada forma vira um intervalo", () => {
    it.each<[string, DataIncerta, DataIncerta, ComparacaoDeDatas]>([
      ["anos diferentes", ano(1950), ano(1952), "antes"],
      ["o mesmo ano, sem mês", ano(1952), ano(1952), "talvez"],
      ["o mesmo dia", ano(1952, 5, 12), ano(1952, 5, 12), "talvez"],
      ["meses diferentes", ano(1952, 5, 12), ano(1952, 6), "antes"],
      ["dias diferentes", ano(1952, 5, 12), ano(1952, 5, 13), "antes"],
      ["o ano contra um mês dentro dele", ano(1952), ano(1952, 6), "talvez"],
      ["o mês contra um dia dentro dele", ano(1952, 6), ano(1952, 6, 30), "talvez"],
      ["entre, com a ponta de cima incluída", entre(1925, 1935), ano(1935), "talvez"],
      ["entre, logo depois da ponta", entre(1925, 1935), ano(1936), "antes"],
      ["entre contra c.", entre(1940, 1945), porVoltaDe(1930), "depois"],
      ["antes de 1950 contra 1949", antesDe(1950), ano(1949), "talvez"],
      ["antes de 1950 contra 1950", antesDe(1950), ano(1950), "antes"],
      ["depois de 1950 contra 1950", depoisDe(1950), ano(1950), "depois"],
      ["depois de 1950 contra 1951", depoisDe(1950), ano(1951), "talvez"],
      ["antes contra antes", antesDe(1950), antesDe(1900), "talvez"],
      ["depois contra antes, sem sobrepor", depoisDe(1950), antesDe(1951), "depois"],
      ["depois contra antes, sobrepondo", depoisDe(1950), antesDe(1960), "talvez"],
      ["anos antes de Cristo", ano(-10), ano(5), "antes"],
    ])("%s: %o contra %o dá %s", (_, a, b, esperado) => {
      expect(compararDatas(a, b)).toBe(esperado);
    });

    it("trocar a ordem inverte a resposta", () => {
      const datas = [
        ano(1952),
        ano(1952, 5, 12),
        porVoltaDe(1930),
        entre(1925, 1935),
        antesDe(1950),
        depoisDe(1950),
      ];
      for (const a of datas) {
        for (const b of datas) {
          expect(compararDatas(b, a), `${JSON.stringify(a)} e ${JSON.stringify(b)}`).toBe(
            inverso[compararDatas(a, b)],
          );
        }
      }
    });
  });

  it.each<[string, unknown]>([
    ["mês 13", { tipo: "em", ano: 1952, mes: 13 }],
    ["forma desconhecida", { tipo: "c.", ano: 1930 }],
    ["entre invertido", { tipo: "entre", de: 1935, ate: 1925 }],
  ])("recusa %s com DADO_INVALIDO", (_, data) => {
    expect(codigoDoErro(() => compararDatas(data as DataIncerta, ano(1950)))).toBe("DADO_INVALIDO");
    expect(codigoDoErro(() => compararDatas(ano(1950), data as DataIncerta))).toBe("DADO_INVALIDO");
  });
});
