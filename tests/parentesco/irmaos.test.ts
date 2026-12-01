import { describe, expect, it } from "vitest";

import { idPessoa, soBiologicas } from "../../src/index.js";
import type { DadosDaArvore } from "../../src/index.js";
import { montarArvoreGeracional } from "../apoio/geracoes.js";
import { familia, p } from "../fixtures/familia.js";
import { gabarito } from "../fixtures/gabarito.js";

describe("irmãos no cálculo de parentesco", () => {
  const arvore = montarArvoreGeracional(familia);

  it.each(gabarito.filter((linha) => linha.linha >= 10 && linha.linha <= 13))(
    "reconhece a linha $linha do gabarito",
    ({ de, para, esperado }) => {
      const resultado = arvore.parentesco(de, para);
      expect(resultado?.nome).toBe(esperado?.nome);
      expect(resultado?.relacao).toEqual(esperado?.relacao);
      expect(resultado?.grau).toBe(2);
      expect(resultado?.parenteNaLei).toBe(true);
    },
  );

  it("classifica meio-irmãs pelo lado materno quando cada uma tem dois genitores", () => {
    const mae = idPessoa("mae");
    const paiA = idPessoa("pai-a");
    const paiB = idPessoa("pai-b");
    const a = idPessoa("a");
    const b = idPessoa("b");
    const dados: DadosDaArvore = {
      pessoas: [
        { id: mae, sexo: "feminino" },
        { id: paiA, sexo: "masculino" },
        { id: paiB, sexo: "masculino" },
        { id: a, sexo: "feminino" },
        { id: b, sexo: "feminino" },
      ],
      filiacoes: [
        { genitor: mae, filho: a, tipo: "biologica" },
        { genitor: paiA, filho: a, tipo: "biologica" },
        { genitor: mae, filho: b, tipo: "biologica" },
        { genitor: paiB, filho: b, tipo: "biologica" },
      ],
      unioes: [],
    };
    const arvoreMaterna = montarArvoreGeracional(dados);
    expect(arvoreMaterna.parentesco(a, b)).toMatchObject({
      nome: "meia-irmã por parte de mãe",
      relacao: {
        tipo: "sangue",
        subida: 1,
        descida: 1,
        sexo: "feminino",
        lado: "materno",
        ligacao: "unilateral",
      },
      grau: 2,
      parenteNaLei: true,
      caminho: [a, mae, b],
    });
  });

  it("não afirma unilateralidade sem os dois genitores de cada pessoa", () => {
    const mae = idPessoa("mae");
    const pai = idPessoa("pai");
    const a = idPessoa("a");
    const b = idPessoa("b");
    const dados: DadosDaArvore = {
      pessoas: [
        { id: mae, sexo: "feminino" },
        { id: pai, sexo: "masculino" },
        { id: a },
        { id: b },
      ],
      filiacoes: [
        { genitor: mae, filho: a, tipo: "biologica" },
        { genitor: pai, filho: a, tipo: "biologica" },
        { genitor: mae, filho: b, tipo: "biologica" },
      ],
      unioes: [],
    };
    const parcial = montarArvoreGeracional(dados);
    expect(parcial.parentesco(a, b)?.relacao).toEqual({
      tipo: "sangue",
      subida: 1,
      descida: 1,
      lado: "materno",
    });
  });

  it("não considera Tiago irmão de Maria sob a linhagem biológica", () => {
    expect(arvore.parentesco(p.maria, p.tiago)?.relacao).toMatchObject({
      tipo: "sangue",
      subida: 1,
      descida: 1,
      ligacao: "bilateral",
    });
    expect(arvore.parentesco(p.maria, p.tiago, { linhagem: soBiologicas })).toBeUndefined();
  });
});
