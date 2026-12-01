// Testes do contrato de tipos. A maior parte das asserções é conferida pelo compilador
// (`npm run typecheck`), e não pelo Vitest: `expectTypeOf` não faz nada em execução.
import { describe, expect, expectTypeOf, it } from "vitest";

import { idPessoa, idUniao } from "../../src/index.js";
import type {
  Achado,
  Arvore,
  ArvoreSoLeitura,
  DadosDaArvore,
  DataIncerta,
  Json,
  OpcoesDaArvore,
  Pessoa,
  ProblemaDeValidacao,
  ProblemaNosDados,
  RegraDeValidacao,
  Relacao,
  Resultado,
  Uniao,
} from "../../src/index.js";

/** Precisa tratar todas as formas: uma forma nova faz o `satisfies never` deixar de compilar. */
function descreverData(data: DataIncerta): string {
  switch (data.tipo) {
    case "em":
      return String(data.ano);
    case "por_volta_de":
      return `c. ${String(data.ano)}`;
    case "entre":
      return `entre ${String(data.de)} e ${String(data.ate)}`;
    case "antes_de":
      return `antes de ${String(data.ano)}`;
    case "depois_de":
      return `depois de ${String(data.ano)}`;
    default:
      return data satisfies never;
  }
}

/** Idem para os quatro tipos de relação do ADR 0008. */
function tipoDaRelacao(relacao: Relacao): string {
  switch (relacao.tipo) {
    case "mesma_pessoa":
      return "a própria pessoa";
    case "sangue":
      return `sangue (${String(relacao.subida)}, ${String(relacao.descida)})`;
    case "conjuge":
      return `cônjuge, ${relacao.situacao}`;
    case "afinidade":
      return `afinidade, ${relacao.forma}`;
    default:
      return relacao satisfies never;
  }
}

describe("DataIncerta", () => {
  it.each<[DataIncerta, string]>([
    [{ tipo: "em", ano: 1952, mes: 5, dia: 12 }, "1952"],
    [{ tipo: "por_volta_de", ano: 1930 }, "c. 1930"],
    [{ tipo: "entre", de: 1925, ate: 1935 }, "entre 1925 e 1935"],
    [{ tipo: "antes_de", ano: 1950 }, "antes de 1950"],
    [{ tipo: "depois_de", ano: 1950 }, "depois de 1950"],
  ])("a forma %o é tratada por um switch exaustivo", (data, esperado) => {
    expect(descreverData(data)).toBe(esperado);
  });

  it("exige os campos de cada forma", () => {
    expectTypeOf<{ tipo: "por_volta_de" }>().not.toExtend<DataIncerta>();
    expectTypeOf<{ tipo: "entre"; ano: 1930 }>().not.toExtend<DataIncerta>();
    expectTypeOf<{ tipo: "c."; ano: 1930 }>().not.toExtend<DataIncerta>();
  });
});

describe("Relacao", () => {
  it.each<[Relacao, string]>([
    [{ tipo: "mesma_pessoa" }, "a própria pessoa"],
    [
      { tipo: "sangue", subida: 2, descida: 1, lado: "materno", ligacao: "bilateral" },
      "sangue (2, 1)",
    ],
    [{ tipo: "conjuge", uniao: "casamento", situacao: "encerrada" }, "cônjuge, encerrada"],
    [
      {
        tipo: "afinidade",
        forma: "parente_do_conjuge",
        subida: 1,
        descida: 0,
        situacao: "vigente",
      },
      "afinidade, parente_do_conjuge",
    ],
  ])("o tipo %o é tratado por um switch exaustivo", (relacao, esperado) => {
    expect(tipoDaRelacao(relacao)).toBe(esperado);
  });
});

describe("DadosDaArvore", () => {
  it("aceita o JSON do ADR 0004, com os ids criados pelas funções", () => {
    const dados = {
      pessoas: [
        {
          id: idPessoa("rosa"),
          nome: "Rosa",
          sexo: "feminino",
          nascimento: { tipo: "por_volta_de", ano: 1930 },
        },
        { id: idPessoa("semnome") },
        { id: idPessoa("jose"), falecimento: {} },
        {
          id: idPessoa("lua"),
          sexo: "outro",
          extras: { raca: "Nelore", brinco: 1042, foto: null },
        },
      ],
      filiacoes: [
        {
          genitor: idPessoa("pedro"),
          filho: idPessoa("tiago"),
          tipo: "adotiva",
          desde: { tipo: "em", ano: 1992 },
        },
      ],
      unioes: [
        {
          id: idUniao("joao-marta"),
          conjuges: [idPessoa("joao"), idPessoa("marta")],
          tipo: "casamento",
          inicio: { tipo: "em", ano: 1978 },
          fim: { data: { tipo: "em", ano: 1988 } },
        },
      ],
    } satisfies DadosDaArvore;

    expect(dados.pessoas).toHaveLength(4);
  });

  it("só exige o id da pessoa, e campo desconhecido é campo ausente, não undefined", () => {
    expectTypeOf<{ id: ReturnType<typeof idPessoa> }>().toExtend<Pessoa>();
    expectTypeOf<{ id: ReturnType<typeof idPessoa>; nome: undefined }>().not.toExtend<Pessoa>();
  });

  it("recusa valores fora dos conjuntos fixos", () => {
    expectTypeOf<{ sexo: "m" }>().not.toExtend<Pick<Pessoa, "sexo">>();
    expectTypeOf<{ tipo: "de_criacao" }>().not.toExtend<{
      tipo: DadosDaArvore["filiacoes"][number]["tipo"];
    }>();
    expectTypeOf<{ tipo: "namoro" }>().not.toExtend<Pick<Uniao, "tipo">>();
  });

  it("guarda os cônjuges como um par", () => {
    type Conjuges = Uniao["conjuges"];
    type Id = ReturnType<typeof idPessoa>;
    expectTypeOf<readonly [Id, Id]>().toExtend<Conjuges>();
    expectTypeOf<readonly [Id]>().not.toExtend<Conjuges>();
    expectTypeOf<readonly [Id, Id, Id]>().not.toExtend<Conjuges>();
  });
});

describe("Json", () => {
  it("aceita o que sobrevive à ida e volta em JSON", () => {
    expectTypeOf<{
      raca: string;
      brinco: number;
      vacinas: string[];
      foto: null;
    }>().toExtend<Json>();
  });

  it("recusa o que não sobrevive", () => {
    expectTypeOf<Date>().not.toExtend<Json>();
    expectTypeOf<undefined>().not.toExtend<Json>();
    expectTypeOf<() => void>().not.toExtend<Json>();
  });
});

describe("Resultado", () => {
  function descrever(resultado: Resultado<number>): string {
    if (resultado.ok) return `valor ${String(resultado.valor)}`;
    return resultado.problemas.map((p) => `${p.code} em ${p.onde}`).join("; ");
  }

  it("entrega o valor quando dá certo", () => {
    expect(descrever({ ok: true, valor: 3 })).toBe("valor 3");
  });

  it("entrega todos os problemas quando dá errado", () => {
    const problemas: ProblemaNosDados[] = [
      { code: "DADO_INVALIDO", mensagem: "mês 13", onde: "pessoas[3].nascimento.mes" },
      { code: "ID_DUPLICADO", mensagem: "lucas repetido", onde: "pessoas[5].id" },
    ];

    expect(descrever({ ok: false, problemas })).toBe(
      "DADO_INVALIDO em pessoas[3].nascimento.mes; ID_DUPLICADO em pessoas[5].id",
    );
  });

  it("não tem valor quando dá errado, nem problemas quando dá certo", () => {
    expectTypeOf<{ ok: false; valor: 3 }>().not.toExtend<Resultado<number>>();
    expectTypeOf<{ ok: true; problemas: [] }>().not.toExtend<Resultado<number>>();
  });
});

describe("Arvore e ArvoreSoLeitura", () => {
  it("Arvore serve onde se espera uma ArvoreSoLeitura (ADR 0006)", () => {
    expectTypeOf<Arvore>().toExtend<ArvoreSoLeitura>();
  });

  it("ArvoreSoLeitura não tem escritas", () => {
    expectTypeOf<ArvoreSoLeitura>().not.toExtend<Arvore>();
    expectTypeOf<ArvoreSoLeitura>().not.toHaveProperty("adicionarPessoa");
    expectTypeOf<ArvoreSoLeitura>().not.toHaveProperty("removerUniao");
    expectTypeOf<ArvoreSoLeitura>().not.toHaveProperty("validar");
    expectTypeOf<ArvoreSoLeitura>().not.toHaveProperty("paraDados");
  });

  it("devolve ancestrais e descendentes por geração (ADR 0003)", () => {
    expectTypeOf<ReturnType<ArvoreSoLeitura["ancestrais"]>[number]>().toEqualTypeOf<{
      readonly pessoa: Pessoa;
      readonly geracao: number;
    }>();
  });

  it("busca a união por id como a pessoa: undefined quando não existe (ADR 0003)", () => {
    expectTypeOf<ReturnType<ArvoreSoLeitura["uniao"]>>().toEqualTypeOf<Uniao | undefined>();
    expectTypeOf<ReturnType<ArvoreSoLeitura["pessoa"]>>().toEqualTypeOf<Pessoa | undefined>();
  });

  it("devolve os cônjuges como pessoas (ADR 0003)", () => {
    expectTypeOf<ReturnType<ArvoreSoLeitura["conjuges"]>>().toEqualTypeOf<readonly Pessoa[]>();
  });

  it("não tem a consulta irmaos (ADR 0003)", () => {
    expectTypeOf<ArvoreSoLeitura>().not.toHaveProperty("irmaos");
  });

  it("devolve undefined, e não lança, quando não há parentesco ou grau", () => {
    expectTypeOf<ReturnType<ArvoreSoLeitura["parentesco"]>>().toExtend<object | undefined>();
    expectTypeOf<undefined>().toExtend<ReturnType<ArvoreSoLeitura["parentesco"]>>();
    expectTypeOf<undefined>().toExtend<ReturnType<ArvoreSoLeitura["grau"]>>();
  });
});

describe("Atualizações (ADR 0003)", () => {
  type MudancasNaPessoa = Parameters<Arvore["atualizarPessoa"]>[1];
  type MudancasNaFiliacao = Parameters<Arvore["atualizarFiliacao"]>[2];
  type MudancasNaUniao = Parameters<Arvore["atualizarUniao"]>[1];
  interface Data {
    tipo: "em";
    ano: 1988;
  }

  it("recebem só o que muda", () => {
    expectTypeOf<{ nome: string }>().toExtend<MudancasNaPessoa>();
    expectTypeOf<{ fim: { data: Data } }>().toExtend<MudancasNaUniao>();
    expectTypeOf<{ tipo: "socioafetiva" }>().toExtend<MudancasNaFiliacao>();
  });

  it("apagam um campo opcional com undefined explícito", () => {
    expectTypeOf<{ fim: undefined }>().toExtend<MudancasNaUniao>();
    expectTypeOf<{ falecimento: undefined; sexo: undefined }>().toExtend<MudancasNaPessoa>();
    expectTypeOf<{ desde: undefined }>().toExtend<MudancasNaFiliacao>();
  });

  it("não apagam um campo obrigatório", () => {
    expectTypeOf<{ tipo: undefined }>().not.toExtend<MudancasNaUniao>();
    expectTypeOf<{ conjuges: undefined }>().not.toExtend<MudancasNaUniao>();
    expectTypeOf<{ tipo: undefined }>().not.toExtend<MudancasNaFiliacao>();
  });

  it("nunca mudam o id", () => {
    expectTypeOf<MudancasNaPessoa>().not.toHaveProperty("id");
    expectTypeOf<MudancasNaUniao>().not.toHaveProperty("id");
  });

  it("na união, os cônjuges não mudam: outro casal é outra união", () => {
    expectTypeOf<MudancasNaUniao>().not.toHaveProperty("conjuges");
  });

  it("na filiação, só mudam o tipo e o desde: outro genitor é outra filiação", () => {
    expectTypeOf<MudancasNaFiliacao>().not.toHaveProperty("genitor");
    expectTypeOf<MudancasNaFiliacao>().not.toHaveProperty("filho");
  });
});

describe("Pontos de extensão", () => {
  it("uma regra do app implementa RegraDeValidacao só lendo a árvore", () => {
    const regraDoApp: RegraDeValidacao = {
      id: "nome_obrigatorio",
      severidadePadrao: "aviso",
      verificar(arvore): readonly Achado[] {
        return arvore
          .pessoas()
          .filter((pessoa) => pessoa.nome === undefined)
          .map((pessoa) => ({ mensagem: "Pessoa sem nome", pessoas: [pessoa.id] }));
      },
    };

    expect(regraDoApp.id).toBe("nome_obrigatorio");
    expectTypeOf<RegraDeValidacao["verificar"]>().parameter(0).toEqualTypeOf<ArvoreSoLeitura>();
  });

  it("um achado incerto marca incerto: true; o certo deixa o campo ausente", () => {
    expectTypeOf<{ mensagem: string; pessoas: []; incerto: true }>().toExtend<Achado>();
    expectTypeOf<{ mensagem: string; pessoas: [] }>().toExtend<Achado>();
  });

  it("o problema de validação traz a regra e a severidade, e não um code", () => {
    expectTypeOf<ProblemaDeValidacao>().toHaveProperty("regra");
    expectTypeOf<ProblemaDeValidacao>().toHaveProperty("severidade");
    expectTypeOf<ProblemaDeValidacao>().not.toHaveProperty("code");
  });

  it("as opções aceitam a configuração do rebanho do ADR 0006", () => {
    const opcoesDoRebanho = {
      nomes: (relacao) => (relacao.tipo === "sangue" ? "parente" : "outro"),
      linhagem: (filiacoes) => filiacoes.filter((f) => f.tipo === "biologica"),
      regras: [],
      severidades: { intervalo_entre_geracoes: "desligada", genitor_nasce_antes_do_filho: "aviso" },
      toleranciaPorVoltaDe: 1,
    } satisfies OpcoesDaArvore;

    expect(opcoesDoRebanho.toleranciaPorVoltaDe).toBe(1);
  });

  it("severidades só aceita erro, aviso ou desligada", () => {
    expectTypeOf<{ x: "bloqueante" }>().not.toExtend<NonNullable<OpcoesDaArvore["severidades"]>>();
  });
});
