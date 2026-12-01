import { describe, expect, it } from "vitest";

import { idPessoa, idUniao } from "../../src/index.js";
import type { DadosDaArvore, Pessoa } from "../../src/index.js";
import { exportarMermaid } from "../../src/mermaid/index.js";
import { familiaCarregada, montarArvore } from "../apoio/arvore.js";
import { familia, p } from "../fixtures/familia.js";
import referencia from "./familia.mmd?raw";

/** As linhas do diagrama, sem o recuo. */
function linhas(dados: DadosDaArvore): string[] {
  return exportarMermaid(montarArvore(dados))
    .split("\n")
    .map((linha) => linha.trim());
}

/** A família de teste com uma pessoa trocada. */
function comPessoa(id: Pessoa["id"], pessoa: Pessoa): DadosDaArvore {
  return {
    ...familia,
    pessoas: familia.pessoas.map((atual) => (atual.id === id ? pessoa : atual)),
  };
}

describe("exportarMermaid: a família de teste", () => {
  it("bate com o arquivo de referência tests/mermaid/familia.mmd", () => {
    expect(exportarMermaid(familiaCarregada())).toBe(referencia.trimEnd());
  });

  it("a união encerrada de João e Marta sai pontilhada e com o período", () => {
    const texto = linhas(familia);
    // João é p6, Marta é p8, e a família deles é a quarta união
    expect(texto).toContain('f4(["casamento 1978–1988"])');
    expect(texto).toContain("p6 -.- f4");
    expect(texto).toContain("p8 -.- f4");
    // A viuvez de Rosa não é um fim: a união de José e Rosa continua com linha cheia
    expect(texto).toContain("p1 --- f1");
  });

  it("Tiago, adotado, sai com seta pontilhada, e Maria com seta cheia", () => {
    const texto = linhas(familia);
    expect(texto).toContain("f3 -.-> p11");
    expect(texto).toContain("f3 --> p10");
    expect(texto.filter((linha) => linha.endsWith(" p11"))).toEqual(["f3 -.-> p11"]);
  });

  it("semnome sai só com o id e na classe incerto", () => {
    const texto = linhas(familia);
    expect(texto).toContain('p13["semnome"]');
    expect(texto.slice(-2)).toEqual([
      "classDef incerto stroke-dasharray: 5 5",
      "class p13 incerto",
    ]);
  });

  it("Rosa sai com c. 1930, e José com 1925–1995", () => {
    const texto = linhas(familia);
    expect(texto).toContain('p1["José<br/>jose · 1925–1995"]');
    expect(texto).toContain('p2["Rosa<br/>rosa · c. 1930"]');
  });
});

describe("exportarMermaid: datas", () => {
  it.each([
    [{ nascimento: { tipo: "em", ano: 1925 }, falecimento: {} }, "1925–?"],
    [{ falecimento: { data: { tipo: "em", ano: 1995 } } }, "?–1995"],
    [{ nascimento: { tipo: "em", ano: 1925, mes: 3 } }, "03/1925"],
    [{ nascimento: { tipo: "em", ano: 1925, mes: 3, dia: 7 } }, "07/03/1925"],
    [{ nascimento: { tipo: "entre", de: 1920, ate: 1930 } }, "1920–1930"],
    [{ nascimento: { tipo: "antes_de", ano: 1950 } }, "antes de 1950"],
    [{ nascimento: { tipo: "depois_de", ano: 1950 } }, "depois de 1950"],
  ] as const)("%o sai como %s", (datas, esperado) => {
    const texto = linhas(comPessoa(p.jose, { id: p.jose, nome: "José", ...datas }));
    expect(texto).toContain(`p1["José<br/>jose · ${esperado}"]`);
  });

  it("uma união sem datas sai só com o tipo, e um fim sem data com ?", () => {
    const dados: DadosDaArvore = {
      ...familia,
      unioes: [
        ...familia.unioes,
        { id: idUniao("rosa-antonio"), conjuges: [p.rosa, p.antonio], tipo: "uniao_estavel" },
        {
          id: idUniao("helena-pedro"),
          conjuges: [p.helena, p.pedro],
          tipo: "casamento",
          inicio: { tipo: "em", ano: 1999 },
          fim: {},
        },
      ],
    };
    const texto = linhas(dados);
    expect(texto).toContain('f8(["união estável"])');
    expect(texto).toContain('f9(["casamento 1999–?"])');
    // Uma união sem filhos só tem as linhas do casal
    expect(texto.filter((linha) => linha.includes("f8"))).toEqual([
      'f8(["união estável"])',
      "p2 --- f8",
      "p3 --- f8",
    ]);
  });
});

describe("exportarMermaid: casos de borda", () => {
  it("filhos de genitores sem união ganham um nó vazio, com as ligações certas", () => {
    const x = idPessoa("x");
    const y = idPessoa("y");
    const dados: DadosDaArvore = {
      ...familia,
      pessoas: [...familia.pessoas, { id: x, nome: "X" }, { id: y, nome: "Y" }],
      filiacoes: [
        ...familia.filiacoes,
        { genitor: p.helena, filho: y, tipo: "biologica" },
        { genitor: x, filho: y, tipo: "socioafetiva" },
      ],
    };
    // Helena é p9, x é p19 e y é p20; a família sem união vem depois das 7 uniões
    expect(linhas(dados).filter((linha) => linha.includes("f8"))).toEqual([
      'f8((" "))',
      "p9 --- f8",
      "p19 --- f8",
      "f8 -.-> p20",
    ]);
  });

  it('um nome com aspas, <, > e # não quebra o rótulo: Maria "Mariinha" <M#>', () => {
    const texto = linhas(
      comPessoa(p.maria, { id: p.maria, nome: 'Maria "Mariinha" <M#>', sexo: "feminino" }),
    );
    const rotulo = texto.find((linha) => linha.startsWith("p10["));

    expect(rotulo).toBe('p10["Maria #quot;Mariinha#quot; #lt;M#35;#gt;<br/>maria"]');
    // Só as aspas que abrem e fecham o rótulo
    expect(rotulo?.split('"')).toHaveLength(3);
  });

  it("uma árvore vazia só tem o flowchart TD", () => {
    expect(exportarMermaid(montarArvore({ pessoas: [], filiacoes: [], unioes: [] }))).toBe(
      "flowchart TD",
    );
  });

  it("gera sempre o mesmo texto", () => {
    const arvore = familiaCarregada();
    expect(exportarMermaid(arvore)).toBe(exportarMermaid(arvore));
  });
});
