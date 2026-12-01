import { describe, expect, it } from "vitest";

import { soBiologicas, todasAsFiliacoes } from "../../src/index.js";
import type { ArvoreSoLeitura, Filiacao, IdPessoa, OpcoesDeConsulta } from "../../src/index.js";
import { montarArvoreGeracional } from "../apoio/geracoes.js";
import { familia, p } from "../fixtures/familia.js";

function genitoresComuns(
  arvore: Pick<ArvoreSoLeitura, "genitores">,
  a: IdPessoa,
  b: IdPessoa,
  opcoes?: OpcoesDeConsulta,
): readonly IdPessoa[] {
  const genitoresDeB = new Set(arvore.genitores(b, opcoes).map((pessoa) => pessoa.id));
  return arvore
    .genitores(a, opcoes)
    .map((pessoa) => pessoa.id)
    .filter((id) => genitoresDeB.has(id));
}

describe("estratégias de linhagem", () => {
  it("inclui todas as filiações por padrão e filtra somente as biológicas quando solicitado", () => {
    const filiacoes: readonly Filiacao[] = Object.freeze([
      { genitor: p.francisca, filho: p.maria, tipo: "biologica" },
      { genitor: p.francisca, filho: p.tiago, tipo: "adotiva" },
      { genitor: p.joao, filho: p.maria, tipo: "socioafetiva" },
    ]);

    expect(todasAsFiliacoes(filiacoes)).toEqual(filiacoes);
    expect(soBiologicas(filiacoes)).toEqual([filiacoes[0]]);
    expect(filiacoes).toHaveLength(3);
  });

  it("faz Tiago deixar de ser irmão de Maria na linhagem biológica", () => {
    const padrao = montarArvoreGeracional(familia);
    const biologica = montarArvoreGeracional(familia, { linhagem: soBiologicas });

    expect(genitoresComuns(padrao, p.maria, p.tiago)).toEqual([p.francisca, p.pedro]);
    expect(genitoresComuns(biologica, p.maria, p.tiago)).toEqual([]);
    expect(genitoresComuns(padrao, p.maria, p.tiago, { linhagem: soBiologicas })).toEqual([]);
    expect(genitoresComuns(biologica, p.maria, p.tiago, { linhagem: todasAsFiliacoes })).toEqual([
      p.francisca,
      p.pedro,
    ]);
  });

  it("aceita uma estratégia criada pelo app em uma chamada", () => {
    const arvore = montarArvoreGeracional(familia);
    const soAdotivas = (filiacoes: readonly Filiacao[]): readonly Filiacao[] =>
      filiacoes.filter((filiacao) => filiacao.tipo === "adotiva");

    expect(
      arvore.ancestrais(p.tiago, { linhagem: soAdotivas }).map(({ pessoa }) => pessoa.id),
    ).toEqual([p.francisca, p.pedro]);
    expect(arvore.ancestrais(p.maria, { linhagem: soAdotivas })).toEqual([]);
  });
});
