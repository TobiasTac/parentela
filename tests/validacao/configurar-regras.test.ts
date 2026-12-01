import { describe, expect, it } from "vitest";
import { ano, criarArvore } from "../../src/index.js";
import type {
  Achado,
  Arvore,
  DadosDaArvore,
  OpcoesDaArvore,
  RegraDeValidacao,
} from "../../src/index.js";
import { familia, p } from "../fixtures/familia.js";

function carregar(dados: DadosDaArvore, opcoes: OpcoesDaArvore): Arvore {
  const resultado = criarArvore(dados, opcoes);
  if (!resultado.ok) throw new Error(JSON.stringify(resultado.problemas));
  return resultado.valor;
}
function problemas(opcoes: unknown, dados: unknown = familia) {
  const resultado = criarArvore(dados, opcoes as OpcoesDaArvore);
  if (resultado.ok) throw new Error("As opções deveriam ser recusadas");
  return resultado.problemas.map(({ code, onde }) => ({ code, onde }));
}
const mariaEm1950: DadosDaArvore = {
  ...familia,
  pessoas: familia.pessoas.map((pessoa) =>
    pessoa.id === p.maria ? { ...pessoa, nascimento: ano(1950) } : pessoa,
  ),
};
const regraDoApp: RegraDeValidacao = {
  id: "minha_regra",
  severidadePadrao: "erro",
  verificar: () => [{ mensagem: "regra do app", pessoas: [p.maria] }],
};

describe("configuração das regras pela API pública", () => {
  it("desliga uma regra padrão", () => {
    expect(
      carregar(mariaEm1950, {
        severidades: { genitor_nasce_antes_do_filho: "desligada" },
      }).validar(),
    ).toEqual([]);
  });
  it("reduz os problemas da regra padrão a aviso", () => {
    expect(
      carregar(mariaEm1950, {
        severidades: { genitor_nasce_antes_do_filho: "aviso" },
      }).validar(),
    ).toEqual([
      {
        regra: "genitor_nasce_antes_do_filho",
        severidade: "aviso",
        mensagem: "Francisca não nasceu antes de Maria.",
        pessoas: [p.maria, p.francisca],
      },
      {
        regra: "genitor_nasce_antes_do_filho",
        severidade: "aviso",
        mensagem: "É possível, mas não certo, que Pedro não tenha nascido antes de Maria.",
        pessoas: [p.maria, p.pedro],
      },
    ]);
  });
  it("substitui a padrão e aplica a severidade à regra substituta", () => {
    expect(
      carregar(mariaEm1950, {
        regras: [{ ...regraDoApp, id: "genitor_nasce_antes_do_filho" }],
        severidades: { genitor_nasce_antes_do_filho: "aviso" },
      }).validar(),
    ).toEqual([
      {
        regra: "genitor_nasce_antes_do_filho",
        severidade: "aviso",
        mensagem: "regra do app",
        pessoas: [p.maria],
      },
    ]);
  });
  it("aceita o id do app e configura sua gravidade", () => {
    expect(
      carregar(familia, {
        regras: [regraDoApp],
        severidades: { minha_regra: "aviso" },
      }).validar(),
    ).toEqual([
      {
        regra: "minha_regra",
        severidade: "aviso",
        mensagem: "regra do app",
        pessoas: [p.maria],
      },
    ]);
  });
  it.each(["regra_que_nao_existe", "impedimento_de_casamento"])(
    "recusa o id desconhecido %s",
    (id) => {
      expect(problemas({ severidades: { [id]: "erro" } })).toEqual([
        { code: "OPCAO_INVALIDA", onde: `opcoes.severidades.${id}` },
      ]);
    },
  );
  it("reconhece um id de pacote somente quando a regra é passada", () => {
    expect(
      criarArvore(familia, {
        regras: [{ ...regraDoApp, id: "impedimento_de_casamento" }],
        severidades: { impedimento_de_casamento: "desligada" },
      }).ok,
    ).toBe(true);
  });
  it.each([
    [{ id: "minha_regra", severidadePadrao: "erro" }, "verificar"],
    [{ ...regraDoApp, id: "" }, "id"],
    [{ ...regraDoApp, id: "   " }, "id"],
    [{ ...regraDoApp, severidadePadrao: "grave" }, "severidadePadrao"],
    [{ ...regraDoApp, verificar: "funcao" }, "verificar"],
  ])("recusa um campo inválido na regra %o", (regra, campo) => {
    expect(problemas({ regras: [regra] })).toEqual([
      { code: "OPCAO_INVALIDA", onde: `opcoes.regras[0].${campo}` },
    ]);
  });
  it.each([null, "regra", 42])("recusa um item que não é regra: %s", (regra) => {
    expect(problemas({ regras: [regra] })).toEqual([
      { code: "OPCAO_INVALIDA", onde: "opcoes.regras[0]" },
    ]);
  });
  it("indica o índice correto e recusa ids repetidos do app", () => {
    expect(problemas({ regras: [regraDoApp, { ...regraDoApp, id: "outra" }, regraDoApp] })).toEqual(
      [{ code: "OPCAO_INVALIDA", onde: "opcoes.regras[2].id" }],
    );
  });
  it("coleta problemas dos dados e das opções no mesmo Resultado", () => {
    const dados = {
      ...familia,
      pessoas: familia.pessoas.map((pessoa) =>
        pessoa.id === p.maria
          ? { ...pessoa, nascimento: { tipo: "em", ano: 1950, mes: 13 } }
          : pessoa,
      ),
    };
    expect(problemas({ severidades: { regra_que_nao_existe: "erro" } }, dados)).toEqual([
      { code: "DADO_INVALIDO", onde: "pessoas[9].nascimento.mes" },
      { code: "OPCAO_INVALIDA", onde: "opcoes.severidades.regra_que_nao_existe" },
    ]);
  });
});

function idadeMinimaDoGenitor(opcoes: { readonly anos: number }): RegraDeValidacao {
  return {
    id: "idade_minima_do_genitor",
    severidadePadrao: "aviso",
    verificar(arvore) {
      const achados: Achado[] = [];
      for (const f of arvore.filiacoes()) {
        if (f.tipo !== "biologica") continue;
        const genitor = arvore.pessoa(f.genitor)?.nascimento;
        const filho = arvore.pessoa(f.filho)?.nascimento;
        if (genitor?.tipo !== "em" || filho?.tipo !== "em") continue;
        if (filho.ano - genitor.ano < opcoes.anos) {
          achados.push({
            mensagem: `Genitor com menos de ${String(opcoes.anos)} anos`,
            pessoas: [f.filho, f.genitor],
          });
        }
      }
      return achados;
    },
  };
}
it("aceita regras criadas por fábrica com limites diferentes", () => {
  const dados: DadosDaArvore = {
    ...familia,
    pessoas: familia.pessoas.map((pessoa) =>
      pessoa.id === p.benedita ? { ...pessoa, nascimento: ano(1940) } : pessoa,
    ),
  };
  expect(carregar(dados, { regras: [idadeMinimaDoGenitor({ anos: 15 })] }).validar()).toEqual([
    {
      regra: "idade_minima_do_genitor",
      severidade: "aviso",
      mensagem: "Genitor com menos de 15 anos",
      pessoas: [p.pedro, p.benedita],
    },
  ]);
  expect(carregar(dados, { regras: [idadeMinimaDoGenitor({ anos: 5 })] }).validar()).toEqual([]);
});
