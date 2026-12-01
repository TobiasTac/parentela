import { describe, expect, it } from "vitest";

import { ErroParentela, idPessoa } from "../../src/index.js";
import type { ArvoreSoLeitura, DadosDaArvore, IdPessoa, Linhagem } from "../../src/index.js";
import { montarArvoreGeracional } from "../apoio/geracoes.js";
import { familia, p } from "../fixtures/familia.js";

const soBiologicas: Linhagem = (filiacoes) =>
  filiacoes.filter((filiacao) => filiacao.tipo === "biologica");

function geracoes(itens: ReturnType<ArvoreSoLeitura["ancestrais"]>): [IdPessoa, number][] {
  return itens.map(({ pessoa, geracao }) => [pessoa.id, geracao]);
}

describe("navegação por gerações", () => {
  const arvore = montarArvoreGeracional(familia);

  it("encontra Rosa na terceira geração dos ancestrais de Lucas", () => {
    const resultado = arvore.ancestrais(p.lucas);
    expect(geracoes(resultado).slice(0, 4)).toEqual([
      [p.maria, 1],
      [p.carlos, 1],
      [p.francisca, 2],
      [p.pedro, 2],
    ]);
    expect(geracoes(resultado)).toContainEqual([p.rosa, 3]);
    expect(arvore.descendeDe(p.lucas, p.rosa)).toBe(true);
    expect(arvore.descendeDe(p.rosa, p.lucas)).toBe(false);
    expect(arvore.descendeDe(p.lucas, p.lucas)).toBe(false);
  });

  it("lista descendentes em ordem de geração", () => {
    const resultado = arvore.descendentes(p.rosa);
    expect(geracoes(resultado)).toContainEqual([p.lucas, 3]);
    expect(resultado.map(({ geracao }) => geracao)).toEqual(
      [...resultado.map(({ geracao }) => geracao)].sort((a, b) => a - b),
    );
    expect(arvore.descendentes(p.lucas)).toEqual([]);
  });

  it("usa a linhagem da árvore e permite sobrescrevê-la na chamada", () => {
    const biologica = montarArvoreGeracional(familia, soBiologicas);
    expect(arvore.ancestrais(p.tiago).map(({ pessoa }) => pessoa.id)).toContain(p.francisca);
    expect(biologica.ancestrais(p.tiago)).toEqual([]);
    expect(arvore.ancestrais(p.tiago, { linhagem: soBiologicas })).toEqual([]);
    expect(
      arvore.descendentes(p.francisca, { linhagem: soBiologicas }).map(({ pessoa }) => pessoa.id),
    ).not.toContain(p.tiago);
    expect(biologica.descendeDe(p.tiago, p.francisca)).toBe(false);
    expect(biologica.descendeDe(p.tiago, p.francisca, { linhagem: (f) => f })).toBe(true);
  });

  it("retém só a geração mais próxima quando há dois caminhos", () => {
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
    expect(geracoes(rebanho.ancestrais(alvo))).toEqual([
      [meio, 1],
      [origem, 1],
    ]);
    expect(geracoes(rebanho.descendentes(origem))).toEqual([
      [meio, 1],
      [alvo, 1],
    ]);
  });

  it("lança PESSOA_NAO_ENCONTRADA para qualquer id ausente", () => {
    const ausente = idPessoa("ausente");
    for (const consulta of [
      () => arvore.ancestrais(ausente),
      () => arvore.descendentes(ausente),
      () => arvore.descendeDe(ausente, p.rosa),
      () => arvore.descendeDe(p.lucas, ausente),
      () => arvore.descendeDe(ausente, ausente),
    ]) {
      expect(consulta).toThrow(ErroParentela);
      try {
        consulta();
      } catch (erro) {
        expect(erro).toMatchObject({ code: "PESSOA_NAO_ENCONTRADA" });
      }
    }
  });
});
