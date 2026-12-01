import { describe, expect, it } from "vitest";

import { criarExportador, idPessoa, idUniao, soBiologicas } from "../../src/index.js";
import type {
  ArvoreSoLeitura,
  DadosDaArvore,
  Familia,
  GanchosDeExportacao,
} from "../../src/index.js";
import { familiaCarregada, montarArvore, retrato } from "../apoio/arvore.js";
import { erroDe } from "../apoio/erros.js";
import { familia, p } from "../fixtures/familia.js";

/** Uma família como uma linha: `familia: jose+rosa [jose-rosa] → francisca, joao`. */
function linha(familia: Familia): string {
  const genitores = familia.genitores.map(({ id }) => id).join("+");
  const uniao = familia.uniao === undefined ? "" : ` [${familia.uniao.id}]`;
  const filhos =
    familia.filhos.length === 0 ? "" : ` → ${familia.filhos.map(({ id }) => id).join(", ")}`;
  return `familia: ${genitores}${uniao}${filhos}`;
}

/** O exportador de teste, escrito como um app escreveria: uma linha por chamada. */
const ganchosDeTeste: GanchosDeExportacao = {
  inicio: () => "inicio",
  pessoa: (pessoa) => `pessoa: ${pessoa.id}`,
  familia: linha,
  fim: () => "fim",
};
const exportar = criarExportador(ganchosDeTeste);

/** Só as linhas das famílias, para os casos que mudam a família de teste. */
const soFamilias = criarExportador({ pessoa: () => "", familia: linha });

/** As famílias que o exportador montou, como o gancho as recebeu. */
function familiasDe(dados: DadosDaArvore): Familia[] {
  const recebidas: Familia[] = [];
  criarExportador({
    pessoa: () => "",
    familia: (familia) => {
      recebidas.push(familia);
      return "";
    },
  })(montarArvore(dados));
  return recebidas;
}

const familiasDaFamiliaDeTeste = [
  "familia: jose+rosa [jose-rosa] → francisca, joao",
  "familia: antonio+benedita [antonio-benedita] → pedro",
  "familia: pedro+francisca [pedro-francisca] → maria, tiago",
  "familia: joao+marta [joao-marta] → ana, semnome",
  "familia: joao+helena [joao-helena] → davi",
  "familia: carlos+maria [carlos-maria] → lucas",
  "familia: ana+rafael [ana-rafael] → beatriz",
];

describe("criarExportador: a família de teste", () => {
  it("chama o início, as 18 pessoas, as 7 famílias e o fim, nessa ordem", () => {
    expect(exportar(familiaCarregada())).toBe(
      [
        "inicio",
        ...familia.pessoas.map(({ id }) => `pessoa: ${id}`),
        ...familiasDaFamiliaDeTeste,
        "fim",
      ].join("\n"),
    );
  });

  it("gera sempre o mesmo texto e não muda a árvore", () => {
    const arvore = familiaCarregada();
    const antes = retrato(arvore);
    expect(exportar(arvore)).toBe(exportar(arvore));
    expect(retrato(arvore)).toStrictEqual(antes);
  });

  it("a família traz as filiações, com o tipo de cada vínculo", () => {
    const pedroFrancisca = familiasDe(familia).find(({ uniao }) => uniao?.id === "pedro-francisca");

    expect(
      pedroFrancisca?.filiacoes.map(({ genitor, filho, tipo }) => [genitor, filho, tipo]),
    ).toEqual([
      [p.francisca, p.maria, "biologica"],
      [p.pedro, p.maria, "biologica"],
      [p.francisca, p.tiago, "adotiva"],
      [p.pedro, p.tiago, "adotiva"],
    ]);
  });

  it("ignora a linhagem da árvore: a adoção aparece mesmo com soBiologicas", () => {
    const texto = soFamilias(familiaCarregada({ linhagem: soBiologicas }));
    expect(texto).toContain("familia: pedro+francisca [pedro-francisca] → maria, tiago");
  });

  it("sem início e fim, e com a pessoa devolvendo vazio, só as famílias, sem linhas vazias", () => {
    expect(soFamilias(familiaCarregada())).toBe(familiasDaFamiliaDeTeste.join("\n"));
  });
});

describe("criarExportador: como as famílias se formam", () => {
  const x = idPessoa("x");
  const y = idPessoa("y");
  const z = idPessoa("z");

  it("uma união sem filhos é uma família só com o casal", () => {
    const dados: DadosDaArvore = {
      ...familia,
      unioes: [
        ...familia.unioes,
        { id: idUniao("rosa-antonio"), conjuges: [p.rosa, p.antonio], tipo: "uniao_estavel" },
      ],
    };
    expect(soFamilias(montarArvore(dados))).toBe(
      [...familiasDaFamiliaDeTeste, "familia: rosa+antonio [rosa-antonio]"].join("\n"),
    );
  });

  it("filhos de genitores sem união formam famílias sem união, na ordem do primeiro filho", () => {
    const dados: DadosDaArvore = {
      ...familia,
      pessoas: [...familia.pessoas, { id: x }, { id: y }, { id: z }],
      filiacoes: [
        ...familia.filiacoes,
        // z vem antes nas filiações, mas y vem antes nas pessoas: a ordem é a das pessoas
        { genitor: x, filho: z, tipo: "biologica" },
        { genitor: p.helena, filho: y, tipo: "biologica" },
        { genitor: x, filho: y, tipo: "biologica" },
      ],
    };
    expect(soFamilias(montarArvore(dados))).toBe(
      [...familiasDaFamiliaDeTeste, "familia: helena+x → y", "familia: x → z"].join("\n"),
    );
    expect(familiasDe(dados).at(-1)).not.toHaveProperty("uniao");
  });

  it("um terceiro genitor tira o filho da família do casal e forma uma família com os três", () => {
    const dados: DadosDaArvore = {
      ...familia,
      filiacoes: [...familia.filiacoes, { genitor: p.helena, filho: p.ana, tipo: "socioafetiva" }],
    };
    const texto = soFamilias(montarArvore(dados));

    expect(texto).toContain("familia: joao+marta [joao-marta] → semnome");
    expect(texto.split("\n").at(-1)).toBe("familia: joao+marta+helena → ana");
  });

  it("um casal com duas uniões põe os filhos na primeira", () => {
    const dados: DadosDaArvore = {
      ...familia,
      unioes: [
        ...familia.unioes,
        { id: idUniao("joao-marta-2"), conjuges: [p.marta, p.joao], tipo: "uniao_estavel" },
      ],
    };
    const texto = soFamilias(montarArvore(dados));

    expect(texto).toContain("familia: joao+marta [joao-marta] → ana, semnome");
    expect(texto.split("\n").at(-1)).toBe("familia: marta+joao [joao-marta-2]");
  });

  it("uma árvore vazia só escreve o início e o fim", () => {
    expect(exportar(montarArvore({ pessoas: [], filiacoes: [], unioes: [] }))).toBe("inicio\nfim");
  });
});

describe("criarExportador: ganchos", () => {
  it("um gancho que lança deixa o erro passar como veio", () => {
    const erro = new Error("formato quebrado");
    const quebrado = criarExportador({
      pessoa: () => "",
      familia: () => {
        throw erro;
      },
    });

    expect(() => quebrado(familiaCarregada())).toThrow(erro);
  });

  it("os ganchos recebem a árvore e podem ser métodos de um objeto", () => {
    const arvore = familiaCarregada();
    const formato = {
      prefixo: "#",
      inicio(recebida: unknown): string {
        expect(recebida).toBe(arvore);
        return `${this.prefixo} árvore`;
      },
      pessoa: () => "",
      familia: () => "",
    };
    expect(criarExportador(formato)(arvore)).toBe("# árvore");
  });

  it("uma visão de leitura incoerente dá PESSOA_NAO_ENCONTRADA, como o resto da lib", () => {
    const arvore = familiaCarregada();
    // Uma visão escrita pelo app que esquece José, mas mantém a união e as filiações dele
    const incoerente = {
      pessoas: () => arvore.pessoas().filter(({ id }) => id !== p.jose),
      filiacoes: () => arvore.filiacoes(),
      unioes: () => arvore.unioes(),
    } as unknown as ArvoreSoLeitura;

    const erro = erroDe(() => criarExportador({ pessoa: () => "", familia: () => "" })(incoerente));
    expect(erro.code).toBe("PESSOA_NAO_ENCONTRADA");
    expect(erro.message).toBe("Não existe pessoa com o id jose.");
  });
});
