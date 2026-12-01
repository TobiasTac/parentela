// Confere a própria fixture: o compilador garante o formato, mas não pega um id trocado, uma
// filiação esquecida ou um sexo errado no gabarito.
import { describe, expect, it } from "vitest";

import type { IdPessoa } from "../../src/index.js";
import { familia, p, u } from "./familia.js";
import { caminhoDaLinha4, gabarito } from "./gabarito.js";

const idsDasPessoas = familia.pessoas.map((pessoa) => pessoa.id);
const existe = (id: IdPessoa): boolean => idsDasPessoas.includes(id);
const ehFiliacao = (genitor: IdPessoa, filho: IdPessoa): boolean =>
  familia.filiacoes.some((f) => f.genitor === genitor && f.filho === filho);

describe("família de teste", () => {
  it("tem 18 pessoas, 20 filiações e 7 uniões", () => {
    expect(familia.pessoas).toHaveLength(18);
    expect(familia.filiacoes).toHaveLength(20);
    expect(familia.unioes).toHaveLength(7);
  });

  it("não repete id de pessoa nem de união", () => {
    expect(new Set(idsDasPessoas).size).toBe(18);
    expect(new Set(familia.unioes.map((uniao) => uniao.id)).size).toBe(7);
  });

  it("usa em p e u os mesmos ids que estão nos dados", () => {
    // Pega `lucas: idPessoa("lukas")`: a chave e o valor precisam ser iguais
    for (const [chave, id] of Object.entries(p)) expect(id).toBe(chave);
    expect(Object.values(p).sort()).toEqual([...idsDasPessoas].sort());

    // O id de cada união são os dois cônjuges ligados por hífen
    for (const uniao of familia.unioes) expect(uniao.id).toBe(uniao.conjuges.join("-"));
    expect(Object.values(u).sort()).toEqual(familia.unioes.map((uniao) => uniao.id).sort());
  });

  it("só aponta para pessoas que existem", () => {
    for (const f of familia.filiacoes) {
      expect(existe(f.genitor), `genitor ${f.genitor}`).toBe(true);
      expect(existe(f.filho), `filho ${f.filho}`).toBe(true);
    }
    for (const uniao of familia.unioes) {
      for (const conjuge of uniao.conjuges)
        expect(existe(conjuge), `cônjuge ${conjuge}`).toBe(true);
    }
  });

  it("dá exatamente dois genitores a cada um dos dez filhos", () => {
    const genitoresPorFilho = new Map<IdPessoa, IdPessoa[]>();
    for (const f of familia.filiacoes) {
      genitoresPorFilho.set(f.filho, [...(genitoresPorFilho.get(f.filho) ?? []), f.genitor]);
    }

    expect([...genitoresPorFilho.keys()].sort()).toEqual(
      [
        p.francisca,
        p.joao,
        p.pedro,
        p.maria,
        p.tiago,
        p.ana,
        p.semnome,
        p.davi,
        p.lucas,
        p.beatriz,
      ].sort(),
    );
    for (const [filho, genitores] of genitoresPorFilho) {
      expect(new Set(genitores).size, `genitores de ${filho}`).toBe(2);
    }
  });

  it("só tem filiações adotivas no Tiago, desde 1992", () => {
    const adotivas = familia.filiacoes.filter((f) => f.tipo === "adotiva");

    expect(adotivas.map((f) => f.genitor).sort()).toEqual([p.francisca, p.pedro].sort());
    for (const f of adotivas) {
      expect(f.filho).toBe(p.tiago);
      expect(f).toMatchObject({ desde: { tipo: "em", ano: 1992 } });
    }
  });

  it("só encerra a união de João e Marta", () => {
    const encerradas = familia.unioes.filter((uniao) => "fim" in uniao);
    expect(encerradas.map((uniao) => uniao.id)).toEqual([u.joaoMarta]);
  });
});

describe("gabarito", () => {
  it("tem as 20 linhas do ADR 0008, em ordem", () => {
    expect(gabarito.map((linha) => linha.linha)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
  });

  it("marca como P1 só as linhas de cônjuge e afinidade (16 a 19)", () => {
    expect(gabarito.filter((linha) => linha.p1).map((linha) => linha.linha)).toEqual([
      16, 17, 18, 19,
    ]);
  });

  it.each(gabarito)("linha $linha: de e para existem na família", ({ de, para }) => {
    expect(existe(de)).toBe(true);
    expect(existe(para)).toBe(true);
  });

  it.each(gabarito.filter((linha) => linha.esperado !== undefined))(
    "linha $linha: o sexo da relação é o de para",
    ({ para, esperado }) => {
      const sexoDePara = familia.pessoas.find((pessoa) => pessoa.id === para);
      const relacao = esperado?.relacao;
      const sexoNaRelacao = relacao && relacao.tipo !== "mesma_pessoa" ? relacao.sexo : undefined;
      const sexoNaFamilia = sexoDePara && "sexo" in sexoDePara ? sexoDePara.sexo : undefined;

      expect(sexoNaRelacao).toBe(sexoNaFamilia);
    },
  );

  it.each(gabarito.filter((linha) => linha.esperado?.relacao.tipo === "sangue"))(
    "linha $linha: no sangue, o grau é a subida mais a descida (art. 1.594)",
    ({ esperado }) => {
      const relacao = esperado?.relacao;
      if (relacao?.tipo !== "sangue") throw new Error("o filtro deveria deixar só sangue");

      expect(esperado?.grau).toBe(relacao.subida + relacao.descida);
    },
  );

  it("tem um caminho da linha 4 que só passa por filiações, subindo de Lucas a Benedita", () => {
    expect(caminhoDaLinha4[0]).toBe(p.lucas);
    expect(caminhoDaLinha4.at(-1)).toBe(p.benedita);
    for (let i = 0; i + 1 < caminhoDaLinha4.length; i++) {
      const filho = caminhoDaLinha4[i];
      const genitor = caminhoDaLinha4[i + 1];
      if (filho === undefined || genitor === undefined) throw new Error("caminho incompleto");
      expect(ehFiliacao(genitor, filho), `${genitor} é genitor de ${filho}`).toBe(true);
    }
  });
});
