import { describe, expect, it } from "vitest";

import { ano, idPessoa, idUniao, porVoltaDe } from "../../src/index.js";
import type { DadosDaArvore, Pessoa } from "../../src/index.js";
import { falhaSemMudar, montarArvore } from "../apoio/arvore.js";
import { familia, p } from "../fixtures/familia.js";

const nina = idPessoa("nina");

/** Para os testes que imitam um app em JavaScript, que passa qualquer coisa. */
const semTipo = (valor: unknown): Pessoa => valor as Pessoa;

describe("consultas de pessoas", () => {
  it("pessoa devolve o registro guardado", () => {
    expect(montarArvore().pessoa(p.rosa)).toStrictEqual({
      id: p.rosa,
      nome: "Rosa",
      sexo: "feminino",
      nascimento: porVoltaDe(1930),
    });
  });

  it("pessoa devolve undefined, e temPessoa devolve false, para um id que não existe", () => {
    const arvore = montarArvore();
    expect(arvore.pessoa(nina)).toBeUndefined();
    expect(arvore.temPessoa(nina)).toBe(false);
    expect(arvore.temPessoa(p.lucas)).toBe(true);
  });

  it("pessoas devolve as 18, na ordem dos dados", () => {
    expect(
      montarArvore()
        .pessoas()
        .map((pessoa) => pessoa.id),
    ).toEqual(familia.pessoas.map((pessoa) => pessoa.id));
  });

  it("paraDados devolve os mesmos dados que entraram", () => {
    expect(montarArvore().paraDados()).toStrictEqual(familia);
  });

  it("o que a árvore devolve não muda e não muda a árvore", () => {
    const arvore = montarArvore();
    const dados = arvore.paraDados();

    expect(Object.isFrozen(arvore.pessoa(p.rosa))).toBe(true);
    expect(Object.isFrozen(arvore.pessoa(p.rosa)?.nascimento)).toBe(true);
    expect(Object.isFrozen(arvore.pessoas())).toBe(true);
    expect(Object.isFrozen(dados.pessoas)).toBe(true);
    expect(Object.isFrozen(dados.filiacoes[0])).toBe(true);
    expect(Object.isFrozen(dados.unioes[0]?.conjuges)).toBe(true);
  });
});

describe("adicionarPessoa", () => {
  it("aceita só o id: campo ausente quer dizer desconhecido", () => {
    const arvore = montarArvore();
    arvore.adicionarPessoa({ id: nina });

    expect(arvore.pessoa(nina)).toStrictEqual({ id: nina });
    expect(arvore.temPessoa(nina)).toBe(true);
    expect(arvore.pessoas()).toHaveLength(19);
    expect(arvore.paraDados().pessoas.at(-1)).toStrictEqual({ id: nina });
  });

  it("guarda todos os campos, inclusive falecimento sem data e extras", () => {
    const arvore = montarArvore();
    const completa: Pessoa = {
      id: nina,
      nome: "Nina",
      sexo: "outro",
      nascimento: ano(1952, 2, 29),
      falecimento: {},
      extras: { raca: "Nelore", brinco: 1042, vacinas: ["aftosa"], foto: null },
    };
    arvore.adicionarPessoa(completa);

    expect(arvore.pessoa(nina)).toStrictEqual(completa);
  });

  it("não guarda campo com undefined explícito", () => {
    const arvore = montarArvore();
    arvore.adicionarPessoa(semTipo({ id: nina, nome: undefined }));

    expect(arvore.pessoa(nina)).toStrictEqual({ id: nina });
  });

  it("guarda uma cópia: mudar o objeto depois não muda a árvore", () => {
    const arvore = montarArvore();
    const pessoa = { id: nina, nome: "Nina", extras: { apelidos: ["Ni"] } };
    arvore.adicionarPessoa(pessoa);
    pessoa.nome = "Outra";
    pessoa.extras.apelidos.push("Nin");

    expect(arvore.pessoa(nina)).toStrictEqual({
      id: nina,
      nome: "Nina",
      extras: { apelidos: ["Ni"] },
    });
  });

  it("recusa id repetido com ID_DUPLICADO, sem mudar a árvore", () => {
    const arvore = montarArvore();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarPessoa({ id: p.maria, nome: "Outra" });
      }),
    ).toBe("ID_DUPLICADO");
  });

  it.each<[string, unknown]>([
    ["mês 13", { id: nina, nascimento: { tipo: "em", ano: 1990, mes: 13 } }],
    ["dia 31 de abril", { id: nina, nascimento: ano(1990, 4, 31) }],
    ["29 de fevereiro fora do bissexto", { id: nina, nascimento: ano(1951, 2, 29) }],
    ["dia sem mês", { id: nina, nascimento: { tipo: "em", ano: 1990, dia: 3 } }],
    ["ano fracionário", { id: nina, nascimento: { tipo: "em", ano: 1990.5 } }],
    ["ano em texto", { id: nina, nascimento: { tipo: "em", ano: "1990" } }],
    ["forma desconhecida", { id: nina, nascimento: { tipo: "c.", ano: 1930 } }],
    ["campo de outra forma", { id: nina, nascimento: { tipo: "por_volta_de", ano: 1930, mes: 2 } }],
    ["entre invertido", { id: nina, nascimento: { tipo: "entre", de: 1935, ate: 1925 } }],
    ["entre sem o fim", { id: nina, nascimento: { tipo: "entre", de: 1925 } }],
    ["data do falecimento inválida", { id: nina, falecimento: { data: { tipo: "em" } } }],
    ["falecimento que não é objeto", { id: nina, falecimento: true }],
    ["campo a mais no falecimento", { id: nina, falecimento: { causa: "febre" } }],
    ["id vazio", { id: "" }],
    ["id que não é texto", { id: 42 }],
    ["sem id", { nome: "Nina" }],
    ["nome que não é texto", { id: nina, nome: 42 }],
    ["sexo desconhecido", { id: nina, sexo: "m" }],
    ["campo que a pessoa não tem", { id: nina, apelido: "Ni" }],
    ["extras que não é objeto", { id: nina, extras: [1, 2] }],
    ["extras com Date", { id: nina, extras: { quando: new Date(0) } }],
    ["extras com função", { id: nina, extras: { f: () => 1 } }],
    ["extras com NaN", { id: nina, extras: { peso: Number.NaN } }],
    ["extras com undefined numa lista", { id: nina, extras: { lista: [undefined] } }],
    ["pessoa que não é objeto", "nina"],
    ["pessoa null", null],
  ])("recusa %s com DADO_INVALIDO, sem mudar a árvore", (_, pessoa) => {
    const arvore = montarArvore();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarPessoa(semTipo(pessoa));
      }),
    ).toBe("DADO_INVALIDO");
    expect(arvore.temPessoa(nina)).toBe(false);
  });

  it("recusa extras com referência circular", () => {
    const arvore = montarArvore();
    const ciclo: Record<string, unknown> = {};
    ciclo.eu = ciclo;
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarPessoa(semTipo({ id: nina, extras: ciclo }));
      }),
    ).toBe("DADO_INVALIDO");
  });

  it("aceita o mesmo objeto duas vezes em extras, sem ser ciclo", () => {
    const arvore = montarArvore();
    const comum = { cor: "malhada" };
    arvore.adicionarPessoa({ id: nina, extras: { mae: comum, pai: comum } });

    expect(arvore.pessoa(nina)?.extras).toStrictEqual({ mae: comum, pai: comum });
  });
});

describe("atualizarPessoa", () => {
  it("muda só os campos informados", () => {
    const arvore = montarArvore();
    arvore.atualizarPessoa(p.rosa, { nascimento: ano(1931), falecimento: {} });

    expect(arvore.pessoa(p.rosa)).toStrictEqual({
      id: p.rosa,
      nome: "Rosa",
      sexo: "feminino",
      nascimento: ano(1931),
      falecimento: {},
    });
  });

  it("apaga um campo com undefined explícito", () => {
    const arvore = montarArvore();
    arvore.atualizarPessoa(p.jose, { falecimento: undefined, sexo: undefined });

    expect(arvore.pessoa(p.jose)).toStrictEqual({
      id: p.jose,
      nome: "José",
      nascimento: ano(1925),
    });
  });

  it("guarda um registro novo: o antigo não muda", () => {
    const arvore = montarArvore();
    const antes = arvore.pessoa(p.rosa);
    arvore.atualizarPessoa(p.rosa, { nome: "Rosa Maria" });

    expect(antes?.nome).toBe("Rosa");
    expect(arvore.pessoa(p.rosa)?.nome).toBe("Rosa Maria");
  });

  it("não muda a posição da pessoa em pessoas()", () => {
    const arvore = montarArvore();
    arvore.atualizarPessoa(p.rosa, { nome: "Rosa Maria" });

    expect(arvore.pessoas()[1]?.id).toBe(p.rosa);
  });

  it("recusa pessoa que não existe com PESSOA_NAO_ENCONTRADA, sem mudar a árvore", () => {
    const arvore = montarArvore();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.atualizarPessoa(nina, { nome: "Nina" });
      }),
    ).toBe("PESSOA_NAO_ENCONTRADA");
  });

  it.each<[string, unknown]>([
    ["mês 13", { nascimento: { tipo: "em", ano: 1930, mes: 13 } }],
    ["sexo desconhecido", { sexo: "f" }],
    ["campo que a pessoa não tem", { apelido: "Rosinha" }],
    ["o id", { id: "rosinha" }],
    ["o mesmo id", { id: "rosa" }],
    ["mudanças que não são objeto", null],
  ])("recusa %s com DADO_INVALIDO, sem mudar a árvore", (_, mudancas) => {
    const arvore = montarArvore();
    const atualizar = (): void => {
      arvore.atualizarPessoa(p.rosa, mudancas as Parameters<typeof arvore.atualizarPessoa>[1]);
    };
    expect(falhaSemMudar(arvore, atualizar)).toBe("DADO_INVALIDO");
  });
});

describe("removerPessoa", () => {
  it("remove quem não tem vínculos", () => {
    const arvore = montarArvore();
    arvore.adicionarPessoa({ id: nina });
    arvore.removerPessoa(nina);

    expect(arvore.temPessoa(nina)).toBe(false);
    expect(arvore.paraDados()).toStrictEqual(familia);
  });

  it("recusa remover Maria, que tem filiações e união, com PESSOA_COM_VINCULOS", () => {
    const arvore = montarArvore();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(p.maria);
      }),
    ).toBe("PESSOA_COM_VINCULOS");
    expect(arvore.temPessoa(p.maria)).toBe(true);
  });

  it.each(familia.pessoas.map((pessoa) => pessoa.id))(
    "recusa remover %s: na família, todos têm vínculos",
    (id) => {
      const arvore = montarArvore();
      expect(
        falhaSemMudar(arvore, () => {
          arvore.removerPessoa(id);
        }),
      ).toBe("PESSOA_COM_VINCULOS");
    },
  );

  it("conta só a união, quando não há filiação", () => {
    const [a, b] = [idPessoa("a"), idPessoa("b")];
    const dados: DadosDaArvore = {
      pessoas: [{ id: a }, { id: b }],
      filiacoes: [],
      unioes: [{ id: idUniao("a-b"), conjuges: [a, b], tipo: "casamento" }],
    };
    const arvore = montarArvore(dados);

    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(b);
      }),
    ).toBe("PESSOA_COM_VINCULOS");
  });

  it("conta a filiação dos dois lados, como genitor e como filho", () => {
    const [mae, filha] = [idPessoa("mae"), idPessoa("filha")];
    const dados: DadosDaArvore = {
      pessoas: [{ id: mae }, { id: filha }],
      filiacoes: [{ genitor: mae, filho: filha, tipo: "biologica" }],
      unioes: [],
    };
    const arvore = montarArvore(dados);

    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(mae);
      }),
    ).toBe("PESSOA_COM_VINCULOS");
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(filha);
      }),
    ).toBe("PESSOA_COM_VINCULOS");
  });

  it("recusa pessoa que não existe com PESSOA_NAO_ENCONTRADA, sem mudar a árvore", () => {
    const arvore = montarArvore();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(nina);
      }),
    ).toBe("PESSOA_NAO_ENCONTRADA");
  });
});
