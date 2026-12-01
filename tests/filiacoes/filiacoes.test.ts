import { describe, expect, it } from "vitest";

import { ano, idPessoa } from "../../src/index.js";
import type { Filiacao, IdPessoa, Linhagem, Pessoa } from "../../src/index.js";
import { erroSemMudar, falhaSemMudar, familiaCarregada } from "../apoio/arvore.js";
import { familia, p, u } from "../fixtures/familia.js";

const nina = idPessoa("nina");

/** Filtro local até o card 13 trazer `soBiologicas`. */
const soBiologicas: Linhagem = (filiacoes) => filiacoes.filter((f) => f.tipo === "biologica");

const ids = (pessoas: readonly Pessoa[]): IdPessoa[] => pessoas.map((pessoa) => pessoa.id);

/** Para os testes que imitam um app em JavaScript, que passa qualquer coisa. */
const semTipo = (valor: unknown): Filiacao => valor as Filiacao;

describe("consultas de filiação", () => {
  it("filiacoes devolve as 20 da família, na ordem dos dados", () => {
    expect(familiaCarregada().filiacoes()).toStrictEqual(familia.filiacoes);
  });

  it("filhos(joao) devolve Ana, semnome e Davi, nessa ordem", () => {
    expect(ids(familiaCarregada().filhos(p.joao))).toEqual([p.ana, p.semnome, p.davi]);
  });

  it("genitores devolve na ordem de inserção", () => {
    expect(ids(familiaCarregada().genitores(p.lucas))).toEqual([p.maria, p.carlos]);
  });

  it("quem não tem genitores nem filhos devolve lista vazia", () => {
    const arvore = familiaCarregada();
    expect(arvore.genitores(p.rosa)).toEqual([]);
    expect(arvore.filhos(p.lucas)).toEqual([]);
  });

  it("id que não existe lança PESSOA_NAO_ENCONTRADA, e não lista vazia (ADR 0003)", () => {
    const arvore = familiaCarregada();
    expect(falhaSemMudar(arvore, () => arvore.genitores(nina))).toBe("PESSOA_NAO_ENCONTRADA");
    expect(falhaSemMudar(arvore, () => arvore.filhos(nina))).toBe("PESSOA_NAO_ENCONTRADA");
  });

  it("o que devolve não muda", () => {
    const arvore = familiaCarregada();
    expect(Object.isFrozen(arvore.filiacoes())).toBe(true);
    expect(Object.isFrozen(arvore.filiacoes()[0])).toBe(true);
    expect(Object.isFrozen(arvore.filhos(p.joao))).toBe(true);
  });

  describe("linhagem", () => {
    it("só biológicas: Tiago, adotado, fica sem genitores", () => {
      expect(familiaCarregada().genitores(p.tiago, { linhagem: soBiologicas })).toEqual([]);
    });

    it("sem linhagem, todas contam: Tiago tem Francisca e Pedro", () => {
      expect(ids(familiaCarregada().genitores(p.tiago))).toEqual([p.francisca, p.pedro]);
    });

    it("só biológicas: Francisca tem só Maria como filha", () => {
      const arvore = familiaCarregada();
      expect(ids(arvore.filhos(p.francisca, { linhagem: soBiologicas }))).toEqual([p.maria]);
      expect(ids(arvore.filhos(p.francisca))).toEqual([p.maria, p.tiago]);
    });

    it("a linhagem só tira filiações: o que ela inventa é ignorado, e a ordem fica", () => {
      const inventada: Filiacao = { genitor: p.rosa, filho: p.ana, tipo: "biologica" };
      const linhagem: Linhagem = (filiacoes) => [inventada, ...[...filiacoes].reverse()];

      expect(ids(familiaCarregada().genitores(p.ana, { linhagem }))).toEqual([p.joao, p.marta]);
    });
  });
});

describe("adicionarFiliacao", () => {
  it("liga genitor e filho, e os dois índices enxergam", () => {
    const arvore = familiaCarregada();
    arvore.adicionarPessoa({ id: nina });
    arvore.adicionarFiliacao({ genitor: p.lucas, filho: nina, tipo: "biologica" });

    expect(ids(arvore.filhos(p.lucas))).toEqual([nina]);
    expect(ids(arvore.genitores(nina))).toEqual([p.lucas]);
    expect(arvore.filiacoes().at(-1)).toStrictEqual({
      genitor: p.lucas,
      filho: nina,
      tipo: "biologica",
    });
  });

  it("guarda o desde e uma cópia: mudar o objeto depois não muda a árvore", () => {
    const arvore = familiaCarregada();
    arvore.adicionarPessoa({ id: nina });
    const filiacao = { genitor: p.ana, filho: nina, tipo: "socioafetiva", desde: ano(2015) };
    arvore.adicionarFiliacao(filiacao as Filiacao);
    filiacao.tipo = "adotiva";

    expect(arvore.filiacoes().at(-1)).toStrictEqual({
      genitor: p.ana,
      filho: nina,
      tipo: "socioafetiva",
      desde: ano(2015),
    });
  });

  describe("ciclo, olhando todos os tipos de filiação", () => {
    it("Lucas como genitor de Maria lança CICLO, com o caminho de Maria até Lucas", () => {
      const arvore = familiaCarregada();
      const erro = erroSemMudar(arvore, () => {
        arvore.adicionarFiliacao({ genitor: p.lucas, filho: p.maria, tipo: "biologica" });
      });

      expect(erro.code).toBe("CICLO");
      expect(erro.detalhes).toStrictEqual({ caminho: [p.maria, p.lucas] });
    });

    it("Lucas como genitor de Benedita traz o caminho inteiro, de geração em geração", () => {
      const arvore = familiaCarregada();
      const erro = erroSemMudar(arvore, () => {
        arvore.adicionarFiliacao({ genitor: p.lucas, filho: p.benedita, tipo: "socioafetiva" });
      });

      expect(erro.code).toBe("CICLO");
      expect(erro.detalhes).toStrictEqual({ caminho: [p.benedita, p.pedro, p.maria, p.lucas] });
    });

    it("Maria como genitora de si mesma lança CICLO, com o caminho só dela", () => {
      const arvore = familiaCarregada();
      const erro = erroSemMudar(arvore, () => {
        arvore.adicionarFiliacao({ genitor: p.maria, filho: p.maria, tipo: "biologica" });
      });

      expect(erro.code).toBe("CICLO");
      expect(erro.detalhes).toStrictEqual({ caminho: [p.maria] });
    });

    it("Tiago como genitor de Francisca lança CICLO: a adoção também conta", () => {
      const arvore = familiaCarregada();
      const erro = erroSemMudar(arvore, () => {
        arvore.adicionarFiliacao({ genitor: p.tiago, filho: p.francisca, tipo: "biologica" });
      });

      expect(erro.code).toBe("CICLO");
      expect(erro.detalhes).toStrictEqual({ caminho: [p.francisca, p.tiago] });
    });

    it("o caminho do erro não muda", () => {
      const arvore = familiaCarregada();
      const erro = erroSemMudar(arvore, () => {
        arvore.adicionarFiliacao({ genitor: p.lucas, filho: p.maria, tipo: "biologica" });
      });

      expect(Object.isFrozen(erro.detalhes?.caminho)).toBe(true);
    });
  });

  it("Francisca como genitora de Maria outra vez lança FILIACAO_DUPLICADA, mesmo com outro tipo", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarFiliacao({ genitor: p.francisca, filho: p.maria, tipo: "adotiva" });
      }),
    ).toBe("FILIACAO_DUPLICADA");
  });

  it.each<[string, IdPessoa, IdPessoa]>([
    ["genitor", nina, p.maria],
    ["filho", p.maria, nina],
  ])("%s que não existe lança PESSOA_NAO_ENCONTRADA", (_, genitor, filho) => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarFiliacao({ genitor, filho, tipo: "biologica" });
      }),
    ).toBe("PESSOA_NAO_ENCONTRADA");
  });

  it.each<[string, unknown]>([
    ["campo extra", { genitor: p.helena, filho: p.ana, tipo: "biologica", papel: "madrasta" }],
    ["tipo de_criacao", { genitor: p.helena, filho: p.ana, tipo: "de_criacao" }],
    ["sem tipo", { genitor: p.helena, filho: p.ana }],
    [
      "desde com mês 13",
      { genitor: p.helena, filho: p.ana, tipo: "adotiva", desde: ano(2000, 13) },
    ],
    ["genitor vazio", { genitor: "", filho: p.ana, tipo: "biologica" }],
    ["filho que não é texto", { genitor: p.helena, filho: 7, tipo: "biologica" }],
    ["filiação que não é objeto", null],
  ])("%s lança DADO_INVALIDO", (_, filiacao) => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarFiliacao(semTipo(filiacao));
      }),
    ).toBe("DADO_INVALIDO");
  });

  describe("o que não bloqueia: são regras de validação (card 18)", () => {
    it("aceita um terceiro genitor para Ana, mesmo biológico", () => {
      const arvore = familiaCarregada();
      arvore.adicionarFiliacao({ genitor: p.helena, filho: p.ana, tipo: "biologica" });

      expect(ids(arvore.genitores(p.ana))).toEqual([p.joao, p.marta, p.helena]);
    });

    it("aceita uma adoção com desde anterior ao nascimento", () => {
      const arvore = familiaCarregada();
      arvore.adicionarFiliacao({
        genitor: p.rafael,
        filho: p.davi,
        tipo: "adotiva",
        desde: ano(1980),
      });

      expect(ids(arvore.genitores(p.davi))).toEqual([p.joao, p.helena, p.rafael]);
    });
  });
});

describe("atualizarFiliacao", () => {
  it("muda o tipo, sem mudar a posição", () => {
    const arvore = familiaCarregada();
    arvore.atualizarFiliacao(p.joao, p.semnome, { tipo: "socioafetiva" });

    expect(arvore.filiacoes()[12]).toStrictEqual({
      genitor: p.joao,
      filho: p.semnome,
      tipo: "socioafetiva",
    });
    expect(ids(arvore.filhos(p.joao))).toEqual([p.ana, p.semnome, p.davi]);
  });

  it("apaga o desde do Tiago com undefined, e a filiação continua sem a data", () => {
    const arvore = familiaCarregada();
    arvore.atualizarFiliacao(p.pedro, p.tiago, { desde: undefined });

    expect(arvore.filiacoes()[9]).toStrictEqual({
      genitor: p.pedro,
      filho: p.tiago,
      tipo: "adotiva",
    });
    expect(ids(arvore.genitores(p.tiago))).toEqual([p.francisca, p.pedro]);
  });

  it("guarda um registro novo: o antigo não muda", () => {
    const arvore = familiaCarregada();
    const antes = arvore.filiacoes()[9];
    arvore.atualizarFiliacao(p.pedro, p.tiago, { tipo: "socioafetiva" });

    expect(antes?.tipo).toBe("adotiva");
  });

  it("Helena como genitora de Ana lança FILIACAO_NAO_ENCONTRADA", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.atualizarFiliacao(p.helena, p.ana, { tipo: "socioafetiva" });
      }),
    ).toBe("FILIACAO_NAO_ENCONTRADA");
  });

  it.each<[string, unknown]>([
    ["tipo: undefined, porque o tipo é obrigatório", { tipo: undefined }],
    ["tipo de_criacao", { tipo: "de_criacao" }],
    ["desde com mês 13", { desde: ano(1992, 13) }],
    ["outro genitor, que é outra filiação", { genitor: p.joao }],
    ["outro filho, que é outra filiação", { filho: p.maria }],
    ["campo extra", { papel: "pai" }],
    ["mudanças que não são objeto", null],
  ])("recusa %s com DADO_INVALIDO", (_, mudancas) => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.atualizarFiliacao(
          p.pedro,
          p.tiago,
          mudancas as Parameters<typeof arvore.atualizarFiliacao>[2],
        );
      }),
    ).toBe("DADO_INVALIDO");
  });
});

describe("removerFiliacao", () => {
  it("o filho some de filhos e o genitor some de genitores", () => {
    const arvore = familiaCarregada();
    arvore.removerFiliacao(p.joao, p.davi);

    expect(ids(arvore.filhos(p.joao))).toEqual([p.ana, p.semnome]);
    expect(ids(arvore.genitores(p.davi))).toEqual([p.helena]);
    expect(arvore.filiacoes()).toHaveLength(19);
  });

  it("religar depois de remover põe a filiação no fim", () => {
    const arvore = familiaCarregada();
    arvore.removerFiliacao(p.joao, p.ana);
    arvore.adicionarFiliacao({ genitor: p.joao, filho: p.ana, tipo: "biologica" });

    expect(ids(arvore.filhos(p.joao))).toEqual([p.semnome, p.davi, p.ana]);
  });

  it("Helena como genitora de Ana lança FILIACAO_NAO_ENCONTRADA", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerFiliacao(p.helena, p.ana);
      }),
    ).toBe("FILIACAO_NAO_ENCONTRADA");
  });

  it("um par com pessoa que não existe também é FILIACAO_NAO_ENCONTRADA", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerFiliacao(nina, p.ana);
      }),
    ).toBe("FILIACAO_NAO_ENCONTRADA");
  });
});

describe("removerPessoa com os índices", () => {
  it("depois de remover as filiações e a união de Maria, removerPessoa(maria) passa", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(p.maria);
      }),
    ).toBe("PESSOA_COM_VINCULOS");

    arvore.removerFiliacao(p.francisca, p.maria);
    arvore.removerFiliacao(p.pedro, p.maria);
    arvore.removerFiliacao(p.maria, p.lucas);
    // Só a união ainda prende Maria
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(p.maria);
      }),
    ).toBe("PESSOA_COM_VINCULOS");

    arvore.removerUniao(u.carlosMaria);
    arvore.removerPessoa(p.maria);

    expect(arvore.temPessoa(p.maria)).toBe(false);
    expect(ids(arvore.filhos(p.francisca))).toEqual([p.tiago]);
    expect(ids(arvore.genitores(p.lucas))).toEqual([p.carlos]);
    expect(arvore.conjuges(p.carlos)).toEqual([]);
  });

  it("uma filiação nova bloqueia a remoção, e removê-la libera", () => {
    const arvore = familiaCarregada();
    arvore.adicionarPessoa({ id: nina });
    arvore.adicionarFiliacao({ genitor: nina, filho: p.lucas, tipo: "socioafetiva" });
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(nina);
      }),
    ).toBe("PESSOA_COM_VINCULOS");

    arvore.removerFiliacao(nina, p.lucas);
    arvore.removerPessoa(nina);

    expect(arvore.temPessoa(nina)).toBe(false);
  });
});
