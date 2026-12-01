import { describe, expect, it } from "vitest";

import { ErroParentela, idPessoa, soBiologicas } from "../../src/index.js";
import type { DadosDaArvore, Parentesco } from "../../src/index.js";
import { montarArvoreGeracional } from "../apoio/geracoes.js";
import { familia, p } from "../fixtures/familia.js";
import { caminhoDaLinha4, gabarito } from "../fixtures/gabarito.js";

const arvore = montarArvoreGeracional(familia);

describe("parentesco de sangue", () => {
  it.each(gabarito.filter((linha) => linha.linha <= 15))(
    "confere a linha $linha do gabarito",
    ({ de, para, esperado }) => {
      const resultado = arvore.parentesco(de, para);
      expect(resultado).toMatchObject(esperado as Parentesco);
      expect(resultado?.relacao).toEqual(esperado?.relacao);
      expect(arvore.grau(de, para)).toBe(esperado?.grau);
      expect(resultado?.caminho[0]).toBe(de);
      expect(resultado?.caminho.at(-1)).toBe(para);
      expect(resultado?.caminho).toHaveLength((esperado?.grau ?? 0) + 1);
      for (const [indice, atual] of (resultado?.caminho ?? []).entries()) {
        const seguinte = resultado?.caminho[indice + 1];
        if (seguinte === undefined) continue;
        expect(
          arvore.genitores(atual).some((pessoa) => pessoa.id === seguinte) ||
            arvore.genitores(seguinte).some((pessoa) => pessoa.id === atual),
        ).toBe(true);
      }
    },
  );

  it("segue o caminho documentado até Benedita", () => {
    expect(arvore.parentesco(p.lucas, p.benedita)?.caminho).toEqual(caminhoDaLinha4);
  });

  it("reconhece a própria pessoa com grau zero", () => {
    expect(arvore.parentesco(p.lucas, p.lucas)).toEqual({
      nome: "a própria pessoa",
      relacao: { tipo: "mesma_pessoa" },
      grau: 0,
      parenteNaLei: false,
      caminho: [p.lucas],
    });
    expect(arvore.grau(p.lucas, p.lucas)).toBe(0);
  });

  it("devolve undefined quando não há ancestral comum", () => {
    expect(arvore.parentesco(p.maria, p.rafael)).toBeUndefined();
    expect(arvore.grau(p.maria, p.rafael)).toBeUndefined();
  });

  it("respeita a linhagem padrão e a sobrescrita na chamada", () => {
    const biologica = montarArvoreGeracional(familia, { linhagem: soBiologicas });
    expect(arvore.parentesco(p.maria, p.tiago)?.relacao).toMatchObject({
      tipo: "sangue",
      ligacao: "bilateral",
    });
    expect(arvore.parentesco(p.maria, p.tiago, { linhagem: soBiologicas })).toBeUndefined();
    expect(biologica.grau(p.maria, p.tiago)).toBeUndefined();
  });

  it("usa os nomes configurados pelo app", () => {
    const personalizada = montarArvoreGeracional(familia, {
      nomes: (relacao) => (relacao.tipo === "sangue" ? "parente do rebanho" : "outro"),
    });
    expect(personalizada.parentesco(p.lucas, p.rosa)?.nome).toBe("parente do rebanho");
    expect(personalizada.parentesco(p.lucas, p.rosa)?.grau).toBe(3);
  });

  it("lança PESSOA_NAO_ENCONTRADA para qualquer id ausente", () => {
    const ausente = idPessoa("ausente");
    for (const consulta of [
      () => arvore.parentesco(ausente, p.rosa),
      () => arvore.parentesco(p.lucas, ausente),
      () => arvore.grau(ausente, p.rosa),
      () => arvore.grau(p.lucas, ausente),
    ]) {
      expect(consulta).toThrow(ErroParentela);
      try {
        consulta();
      } catch (erro) {
        expect(erro).toMatchObject({ code: "PESSOA_NAO_ENCONTRADA" });
      }
    }
  });

  it("prefere o menor grau quando há ancestrais comuns em distâncias diferentes", () => {
    const origem = idPessoa("origem");
    const meio = idPessoa("meio");
    const alvo = idPessoa("alvo");
    const dados: DadosDaArvore = {
      pessoas: [{ id: origem }, { id: meio }, { id: alvo }],
      filiacoes: [
        { genitor: origem, filho: meio, tipo: "biologica" },
        { genitor: meio, filho: alvo, tipo: "biologica" },
        { genitor: origem, filho: alvo, tipo: "biologica" },
      ],
      unioes: [],
    };
    const rebanho = montarArvoreGeracional(dados);
    expect(rebanho.parentesco(alvo, origem)?.caminho).toEqual([alvo, origem]);
    expect(rebanho.grau(alvo, origem)).toBe(1);
  });

  it("não afirma ligação unilateral quando faltam genitores cadastrados", () => {
    const mae = idPessoa("mae");
    const a = idPessoa("a");
    const b = idPessoa("b");
    const dados: DadosDaArvore = {
      pessoas: [{ id: mae, sexo: "feminino" }, { id: a }, { id: b }],
      filiacoes: [
        { genitor: mae, filho: a, tipo: "biologica" },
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
});
