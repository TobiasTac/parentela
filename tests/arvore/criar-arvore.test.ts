import { describe, expect, it } from "vitest";

import { criarArvore, idPessoa, soBiologicas, todasAsFiliacoes } from "../../src/index.js";
import type { ProblemaNosDados, RegraDeValidacao, Resultado } from "../../src/index.js";
import { familiaCarregada } from "../apoio/arvore.js";
import { familia, p } from "../fixtures/familia.js";
import { caminhoDaLinha4, gabarito } from "../fixtures/gabarito.js";

/** Os problemas de um resultado que falhou, como `[code, onde]`, para comparar de uma vez. */
function problemasDe(resultado: Resultado<unknown>): [string, string][] {
  if (resultado.ok) throw new Error("Era para os dados terem problemas.");
  return resultado.problemas.map(({ code, onde }: ProblemaNosDados) => [code, onde]);
}

/** A família com mudanças: o JSON que um app mandaria, ainda sem conferência. */
function familiaCom(mudar: (dados: { pessoas: unknown[]; filiacoes: unknown[] }) => void): unknown {
  const dados = JSON.parse(JSON.stringify(familia)) as {
    pessoas: unknown[];
    filiacoes: unknown[];
  };
  mudar(dados);
  return dados;
}

describe("criarArvore: ida e volta", () => {
  it("o JSON da família vira árvore e volta igual", () => {
    const dados = familiaCarregada().paraDados();
    expect(dados).toStrictEqual(familia);

    const deNovo = criarArvore(JSON.parse(JSON.stringify(dados)));
    expect(deNovo.ok && deNovo.valor.paraDados()).toStrictEqual(familia);
  });

  it("os extras voltam como entraram", () => {
    const entrada = familiaCom(({ pessoas }) => {
      pessoas[0] = { ...(pessoas[0] as object), extras: { apelido: "Zé" } };
    });
    const resultado = criarArvore(entrada);

    expect(resultado.ok && resultado.valor.pessoa(p.jose)?.extras).toStrictEqual({
      apelido: "Zé",
    });
    expect(resultado.ok && resultado.valor.paraDados()).toStrictEqual(entrada);
  });

  it("mexer no que paraDados devolve não muda a árvore", () => {
    const arvore = familiaCarregada();
    const dados = arvore.paraDados() as unknown as {
      pessoas: { nome?: string }[];
      filiacoes: unknown[];
    };

    dados.pessoas[0] = { nome: "Outro" };
    dados.filiacoes.length = 0;

    expect(arvore.paraDados()).toStrictEqual(familia);
    expect(arvore.paraDados()).not.toBe(arvore.paraDados());
  });
});

describe("criarArvore: problemas nos dados", () => {
  it("devolve os três problemas de uma vez, cada um com o seu lugar", () => {
    const entrada = familiaCom(({ pessoas, filiacoes }) => {
      pessoas[1] = { id: p.rosa, nascimento: { tipo: "em", ano: 1930, mes: 13 } };
      pessoas.push({ id: p.lucas });
      filiacoes.push({ genitor: "fantasma", filho: p.lucas, tipo: "biologica" });
    });

    expect(problemasDe(criarArvore(entrada))).toEqual([
      ["DADO_INVALIDO", "pessoas[1].nascimento.mes"],
      ["ID_DUPLICADO", "pessoas[18].id"],
      ["PESSOA_NAO_ENCONTRADA", "filiacoes[20].genitor"],
    ]);
  });

  it("um erro não gera outros em cascata", () => {
    const entrada = familiaCom(({ pessoas, filiacoes }) => {
      // Rosa tem filiações; o mês errado não as faz apontar para alguém que não existe
      pessoas[1] = { id: p.rosa, nascimento: { tipo: "em", ano: 1930, mes: 13 } };
      // Uma filiação com formato errado não é conferida de novo nas referências
      filiacoes.push({ genitor: "fantasma", filho: p.lucas, tipo: "inventada" });
    });

    expect(problemasDe(criarArvore(entrada))).toEqual([
      ["DADO_INVALIDO", "pessoas[1].nascimento.mes"],
      ["DADO_INVALIDO", "filiacoes[20].tipo"],
    ]);
  });

  it("um ciclo vira um problema CICLO", () => {
    const entrada = familiaCom(({ filiacoes }) => {
      filiacoes.push({ genitor: p.tiago, filho: p.francisca, tipo: "socioafetiva" });
    });

    expect(problemasDe(criarArvore(entrada))).toEqual([["CICLO", "filiacoes[20]"]]);
  });

  it.each([
    ["null", null],
    ["um texto", "família"],
    ["uma lista", []],
  ])("%s devolve ok: false sem lançar", (_, entrada) => {
    expect(problemasDe(criarArvore(entrada))).toEqual([["DADO_INVALIDO", ""]]);
  });

  it("um objeto vazio diz quais listas faltam", () => {
    expect(problemasDe(criarArvore({}))).toEqual([
      ["DADO_INVALIDO", "pessoas"],
      ["DADO_INVALIDO", "filiacoes"],
      ["DADO_INVALIDO", "unioes"],
    ]);
  });

  it("listas vazias são uma árvore vazia", () => {
    const resultado = criarArvore({ pessoas: [], filiacoes: [], unioes: [] });
    expect(resultado.ok && resultado.valor.pessoas()).toEqual([]);
  });
});

describe("criarArvore: opções", () => {
  it.each([
    [{ toleranciaPorVoltaDe: -1 }, "opcoes.toleranciaPorVoltaDe"],
    [{ toleranciaPorVoltaDe: 2.5 }, "opcoes.toleranciaPorVoltaDe"],
    [{ toleranciaPorVoltaDe: "5" }, "opcoes.toleranciaPorVoltaDe"],
    [{ linhagem: "biologica" }, "opcoes.linhagem"],
    [{ nomes: {} }, "opcoes.nomes"],
  ])("%o dá OPCAO_INVALIDA", (opcoes, onde) => {
    // O app em JavaScript pode mandar qualquer coisa: o teste imita isso
    expect(problemasDe(criarArvore(familia, opcoes as never))).toEqual([["OPCAO_INVALIDA", onde]]);
  });

  it("problemas nos dados e nas opções saem juntos", () => {
    expect(problemasDe(criarArvore({}, { toleranciaPorVoltaDe: -1 }))).toContainEqual([
      "OPCAO_INVALIDA",
      "opcoes.toleranciaPorVoltaDe",
    ]);
  });

  it("a linhagem da árvore vale em toda consulta, e a da chamada passa na frente", () => {
    const arvore = familiaCarregada({ linhagem: soBiologicas });

    expect(arvore.parentesco(p.maria, p.tiago)).toBeUndefined();
    expect(arvore.genitores(p.tiago)).toEqual([]);
    expect(
      arvore.parentesco(p.maria, p.tiago, { linhagem: todasAsFiliacoes })?.relacao,
    ).toMatchObject({ tipo: "sangue", subida: 1, descida: 1 });
  });

  it("os nomes da árvore aparecem no parentesco", () => {
    const arvore = familiaCarregada({ nomes: (relacao) => `parente (${relacao.tipo})` });
    expect(arvore.parentesco(p.lucas, p.maria)?.nome).toBe("parente (sangue)");
  });

  it("validar() roda as regras das opções sobre uma visão só de leitura", () => {
    const regra: RegraDeValidacao = {
      id: "conferencia",
      severidadePadrao: "erro",
      verificar: (leitura) => {
        expect("adicionarPessoa" in leitura).toBe(false);
        return [{ mensagem: "Conferir Lucas", pessoas: [p.lucas] }];
      },
    };
    const arvore = familiaCarregada({ regras: [regra], severidades: { conferencia: "aviso" } });

    expect(arvore.validar()).toEqual([
      { regra: "conferencia", severidade: "aviso", mensagem: "Conferir Lucas", pessoas: [p.lucas] },
    ]);
  });
});

describe("criarArvore: gabarito do ADR 0008", () => {
  const arvore = familiaCarregada();

  it.each(gabarito.filter(({ linha }) => linha <= 15))("linha $linha", ({ de, para, esperado }) => {
    expect(arvore.parentesco(de, para)).toMatchObject(esperado ?? {});
    if (esperado === undefined) expect(arvore.parentesco(de, para)).toBeUndefined();
  });

  it("linha 4 com o caminho", () => {
    const linha4 = gabarito.find(({ linha }) => linha === 4);
    expect(linha4 && arvore.parentesco(linha4.de, linha4.para)?.caminho).toEqual(caminhoDaLinha4);
  });
});

describe("pessoa que não existe", () => {
  it("as consultas de parentesco usam o mesmo erro do grafo", () => {
    const arvore = familiaCarregada();
    const fantasma = idPessoa("fantasma");
    expect(() => arvore.genitores(fantasma)).toThrow(/^Não existe pessoa com o id fantasma\.$/);
    expect(() => arvore.ancestrais(fantasma)).toThrow(/^Não existe pessoa com o id fantasma\.$/);
    expect(() => arvore.grau(p.lucas, fantasma)).toThrow(/^Não existe pessoa com o id fantasma\.$/);
  });
});
