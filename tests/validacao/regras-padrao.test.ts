import { describe, expect, it } from "vitest";
import { ano, idPessoa } from "../../src/index.js";
import type { DadosDaArvore, IdPessoa, Pessoa, ProblemaDeValidacao } from "../../src/index.js";
import { validarArvore } from "../../src/validacao/index.js";
import { montarArvore } from "../apoio/arvore.js";
import { familiaParaValidacao } from "../apoio/validacao.js";
import { familia, p } from "../fixtures/familia.js";

function mudarPessoa(id: IdPessoa, mudancas: Partial<Pessoa>): DadosDaArvore {
  return {
    ...familia,
    pessoas: familia.pessoas.map((pessoa) =>
      pessoa.id === id ? { ...pessoa, ...mudancas } : pessoa,
    ),
  };
}
function relatorio(dados: DadosDaArvore = familia, toleranciaPorVoltaDe = 5) {
  return validarArvore(familiaParaValidacao(dados).arvore, { toleranciaPorVoltaDe });
}
function problema(
  regra: string,
  mensagem: string,
  pessoas: readonly IdPessoa[],
  severidade: "erro" | "aviso" = "erro",
): ProblemaDeValidacao {
  return { regra, mensagem, pessoas, severidade };
}

describe("regras padrão", () => {
  it("aceita a família completa", () => {
    expect(relatorio()).toEqual([]);
  });

  it("aponta Maria em 1950 antes de Francisca e a incerteza com Pedro em 1950", () => {
    expect(relatorio(mudarPessoa(p.maria, { nascimento: ano(1950) }))).toEqual([
      problema("genitor_nasce_antes_do_filho", "Francisca não nasceu antes de Maria.", [
        p.maria,
        p.francisca,
      ]),
      problema(
        "genitor_nasce_antes_do_filho",
        "É possível, mas não certo, que Pedro não tenha nascido antes de Maria.",
        [p.maria, p.pedro],
        "aviso",
      ),
    ]);
  });

  it("gera somente um erro quando Maria nasce em 1951", () => {
    expect(relatorio(mudarPessoa(p.maria, { nascimento: ano(1951) }))).toEqual([
      problema("genitor_nasce_antes_do_filho", "Francisca não nasceu antes de Maria.", [
        p.maria,
        p.francisca,
      ]),
    ]);
  });

  it("aponta José falecido em 1920", () => {
    expect(relatorio(mudarPessoa(p.jose, { falecimento: { data: ano(1920) } }))).toEqual([
      problema("falecimento_depois_do_nascimento", "José faleceu antes de nascer.", [p.jose]),
    ]);
  });

  it("conta o terceiro genitor biológico", () => {
    expect(
      relatorio({
        ...familia,
        filiacoes: [...familia.filiacoes, { genitor: p.helena, filho: p.ana, tipo: "biologica" }],
      }),
    ).toEqual([
      problema(
        "no_maximo_dois_genitores_biologicos",
        "Ana tem mais de dois genitores biológicos: João, Marta, Helena.",
        [p.ana, p.joao, p.marta, p.helena],
      ),
    ]);
  });

  it.each([
    [1988, "erro"],
    [1990, "aviso"],
  ] as const)("compara adoção em %s", (anoDaAdocao, severidade) => {
    const dados: DadosDaArvore = {
      ...familia,
      filiacoes: familia.filiacoes.map((f) =>
        f.genitor === p.francisca && f.filho === p.tiago ? { ...f, desde: ano(anoDaAdocao) } : f,
      ),
    };
    const mensagem =
      severidade === "erro"
        ? "A adoção de Tiago por Francisca ocorreu antes do nascimento."
        : "É possível, mas não certo, que a adoção de Tiago por Francisca tenha ocorrido antes do nascimento.";
    expect(relatorio(dados)).toEqual([
      problema("adocao_depois_do_nascimento", mensagem, [p.tiago, p.francisca], severidade),
    ]);
  });

  it.each([
    [1932, 5, true],
    [1936, 5, false],
    [1936, 10, true],
  ] as const)("compara Francisca em %s com margem %s", (nascimento, margem, temAviso) => {
    expect(relatorio(mudarPessoa(p.francisca, { nascimento: ano(nascimento) }), margem)).toEqual(
      temAviso
        ? [
            problema(
              "genitor_nasce_antes_do_filho",
              "É possível, mas não certo, que Rosa não tenha nascido antes de Francisca.",
              [p.francisca, p.rosa],
              "aviso",
            ),
          ]
        : [],
    );
  });

  it("permite nascimento e falecimento no mesmo dia", () => {
    expect(
      relatorio(
        mudarPessoa(p.jose, {
          nascimento: ano(1925, 3, 10),
          falecimento: { data: ano(1925, 3, 10) },
        }),
      ),
    ).toEqual([]);
  });

  it("recusa genitor nascido no mesmo dia do filho", () => {
    const a = idPessoa("a"),
      b = idPessoa("b");
    expect(
      relatorio({
        pessoas: [
          { id: a, nascimento: ano(2000, 1, 1) },
          { id: b, nascimento: ano(2000, 1, 1) },
        ],
        filiacoes: [{ genitor: a, filho: b, tipo: "biologica" }],
        unioes: [],
      }),
    ).toEqual([problema("genitor_nasce_antes_do_filho", "a não nasceu antes de b.", [b, a])]);
  });

  it("ignora datas ausentes e respeita os tipos de filiação", () => {
    const a = idPessoa("a"),
      b = idPessoa("b"),
      c = idPessoa("c"),
      d = idPessoa("d");
    const dados: DadosDaArvore = {
      pessoas: [
        { id: a, nascimento: ano(2000), falecimento: {} },
        { id: b, nascimento: ano(1990) },
        { id: c },
        { id: d },
      ],
      filiacoes: [
        { genitor: a, filho: b, tipo: "adotiva", desde: ano(2010) },
        { genitor: d, filho: b, tipo: "socioafetiva", desde: ano(1980) },
        { genitor: a, filho: c, tipo: "biologica" },
        { genitor: b, filho: c, tipo: "adotiva", desde: ano(1980) },
      ],
      unioes: [],
    };
    expect(relatorio(dados)).toEqual([]);
  });

  it("aceita um terceiro genitor socioafetivo", () => {
    expect(
      relatorio({
        ...familia,
        filiacoes: [
          ...familia.filiacoes,
          { genitor: p.helena, filho: p.ana, tipo: "socioafetiva" },
        ],
      }),
    ).toEqual([]);
  });

  it("consulta os registros de filiação mesmo quando genitores usa outra linhagem", () => {
    const arvore = montarArvore(mudarPessoa(p.maria, { nascimento: ano(1951) }), {
      linhagem: () => [],
    });
    expect(validarArvore(arvore, {})).toEqual([
      problema("genitor_nasce_antes_do_filho", "Francisca não nasceu antes de Maria.", [
        p.maria,
        p.francisca,
      ]),
    ]);
  });
});
