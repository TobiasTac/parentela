import { describe, expect, it } from "vitest";

import { ano, idPessoa, idUniao } from "../../src/index.js";
import type { IdPessoa, IdUniao, Pessoa, Uniao } from "../../src/index.js";
import { falhaSemMudar, familiaCarregada } from "../apoio/arvore.js";
import { familia, p, u } from "../fixtures/familia.js";

const nina = idPessoa("nina");
const inexistente = idUniao("nao-existe");

const ids = (pessoas: readonly Pessoa[]): IdPessoa[] => pessoas.map((pessoa) => pessoa.id);

/** Para os testes que imitam um app em JavaScript, que passa qualquer coisa. */
const semTipo = (valor: unknown): Uniao => valor as Uniao;

type MudancasNaUniao = Parameters<ReturnType<typeof familiaCarregada>["atualizarUniao"]>[1];

describe("consultas de união", () => {
  it("unioes devolve as 7 da família, na ordem dos dados", () => {
    expect(familiaCarregada().unioes()).toStrictEqual(familia.unioes);
  });

  it("uniao devolve o registro guardado", () => {
    expect(familiaCarregada().uniao(u.joaoMarta)).toStrictEqual({
      id: u.joaoMarta,
      conjuges: [p.joao, p.marta],
      tipo: "casamento",
      inicio: ano(1978),
      fim: { data: ano(1988) },
    });
  });

  it("uniao devolve undefined para um id que não existe (ADR 0003)", () => {
    expect(familiaCarregada().uniao(inexistente)).toBeUndefined();
  });

  it("o que devolve não muda", () => {
    const arvore = familiaCarregada();
    expect(Object.isFrozen(arvore.unioes())).toBe(true);
    expect(Object.isFrozen(arvore.uniao(u.joaoMarta)?.conjuges)).toBe(true);
    expect(Object.isFrozen(arvore.uniao(u.joaoMarta)?.fim)).toBe(true);
    expect(Object.isFrozen(arvore.conjuges(p.joao))).toBe(true);
  });

  describe("conjuges conta a história (ADR 0003)", () => {
    it("conjuges(joao) devolve Marta, de quem se divorciou, e Helena, nessa ordem", () => {
      expect(ids(familiaCarregada().conjuges(p.joao))).toEqual([p.marta, p.helena]);
    });

    it("vale dos dois lados da união", () => {
      const arvore = familiaCarregada();
      expect(ids(arvore.conjuges(p.marta))).toEqual([p.joao]);
      expect(ids(arvore.conjuges(p.helena))).toEqual([p.joao]);
    });

    it("conjuges(rosa) devolve José, mesmo viúva", () => {
      expect(ids(familiaCarregada().conjuges(p.rosa))).toEqual([p.jose]);
    });

    it("conjuges(lucas) devolve uma lista vazia", () => {
      expect(familiaCarregada().conjuges(p.lucas)).toEqual([]);
    });

    it("um id que não existe lança PESSOA_NAO_ENCONTRADA, e não lista vazia", () => {
      const arvore = familiaCarregada();
      expect(falhaSemMudar(arvore, () => arvore.conjuges(nina))).toBe("PESSOA_NAO_ENCONTRADA");
    });
  });

  it("a viuvez não é gravada: José e Rosa não têm fim, e José está falecido (ADR 0004)", () => {
    const arvore = familiaCarregada();

    expect(arvore.uniao(u.joseRosa)).not.toHaveProperty("fim");
    expect(arvore.pessoa(p.jose)?.falecimento).toStrictEqual({ data: ano(1995) });
  });
});

describe("adicionarUniao", () => {
  const ninaLucas = idUniao("nina-lucas");

  it("registra a união, e os dois cônjuges se enxergam", () => {
    const arvore = familiaCarregada();
    arvore.adicionarPessoa({ id: nina });
    const uniao: Uniao = {
      id: ninaLucas,
      conjuges: [nina, p.lucas],
      tipo: "uniao_estavel",
      inicio: ano(2025, 6),
    };
    arvore.adicionarUniao(uniao);

    expect(arvore.uniao(ninaLucas)).toStrictEqual(uniao);
    expect(arvore.unioes().at(-1)).toStrictEqual(uniao);
    expect(ids(arvore.conjuges(nina))).toEqual([p.lucas]);
    expect(ids(arvore.conjuges(p.lucas))).toEqual([nina]);
  });

  it("aceita fim sem data: a união terminou e não se sabe quando", () => {
    const arvore = familiaCarregada();
    arvore.adicionarPessoa({ id: nina });
    arvore.adicionarUniao({ id: ninaLucas, conjuges: [nina, p.lucas], tipo: "casamento", fim: {} });

    expect(arvore.uniao(ninaLucas)?.fim).toStrictEqual({});
  });

  it("guarda uma cópia: mudar o objeto depois não muda a árvore", () => {
    const arvore = familiaCarregada();
    arvore.adicionarPessoa({ id: nina });
    const conjuges: [IdPessoa, IdPessoa] = [nina, p.lucas];
    arvore.adicionarUniao({ id: ninaLucas, conjuges, tipo: "casamento" });
    conjuges[1] = p.beatriz;

    expect(arvore.uniao(ninaLucas)?.conjuges).toEqual([nina, p.lucas]);
    expect(arvore.conjuges(p.beatriz)).toEqual([]);
  });

  it("uma união de João com João lança CONJUGES_IGUAIS", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarUniao({
          id: idUniao("joao-joao"),
          conjuges: [p.joao, p.joao],
          tipo: "casamento",
        });
      }),
    ).toBe("CONJUGES_IGUAIS");
  });

  it.each<[string, readonly [IdPessoa, IdPessoa]]>([
    ["o primeiro", [nina, p.lucas]],
    ["o segundo", [p.lucas, nina]],
  ])("%s cônjuge que não existe lança PESSOA_NAO_ENCONTRADA", (_, conjuges) => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarUniao({ id: ninaLucas, conjuges, tipo: "casamento" });
      }),
    ).toBe("PESSOA_NAO_ENCONTRADA");
  });

  it("outra união com o id joao-marta lança ID_DUPLICADO", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarUniao({ id: u.joaoMarta, conjuges: [p.carlos, p.ana], tipo: "casamento" });
      }),
    ).toBe("ID_DUPLICADO");
  });

  it.each<[string, unknown]>([
    ["campo extra", { id: ninaLucas, conjuges: [p.ana, p.lucas], tipo: "casamento", regime: "x" }],
    ["tipo namoro", { id: ninaLucas, conjuges: [p.ana, p.lucas], tipo: "namoro" }],
    ["sem tipo", { id: ninaLucas, conjuges: [p.ana, p.lucas] }],
    [
      "conjuges com três pessoas",
      { id: ninaLucas, conjuges: [p.ana, p.lucas, p.davi], tipo: "casamento" },
    ],
    ["conjuges com uma pessoa", { id: ninaLucas, conjuges: [p.ana], tipo: "casamento" }],
    ["conjuges que não é lista", { id: ninaLucas, conjuges: p.ana, tipo: "casamento" }],
    ["cônjuge vazio", { id: ninaLucas, conjuges: [p.ana, ""], tipo: "casamento" }],
    [
      "inicio com mês 13",
      { id: ninaLucas, conjuges: [p.ana, p.lucas], tipo: "casamento", inicio: ano(2000, 13) },
    ],
    [
      "fim que não é objeto",
      { id: ninaLucas, conjuges: [p.ana, p.lucas], tipo: "casamento", fim: 2020 },
    ],
    [
      "fim com campo extra",
      { id: ninaLucas, conjuges: [p.ana, p.lucas], tipo: "casamento", fim: { motivo: "divórcio" } },
    ],
    [
      "data do fim inválida",
      {
        id: ninaLucas,
        conjuges: [p.ana, p.lucas],
        tipo: "casamento",
        fim: { data: { tipo: "em" } },
      },
    ],
    ["id vazio", { id: "", conjuges: [p.ana, p.lucas], tipo: "casamento" }],
    ["união que não é objeto", null],
  ])("%s lança DADO_INVALIDO", (_, uniao) => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.adicionarUniao(semTipo(uniao));
      }),
    ).toBe("DADO_INVALIDO");
  });

  describe("a ordem das conferências: formato, pessoas, id repetido e cônjuges iguais", () => {
    it.each<[string, unknown, string]>([
      [
        "formato antes das pessoas",
        { id: ninaLucas, conjuges: [nina, p.lucas], tipo: "namoro" },
        "DADO_INVALIDO",
      ],
      [
        "pessoas antes do id repetido",
        { id: u.joaoMarta, conjuges: [nina, p.lucas], tipo: "casamento" },
        "PESSOA_NAO_ENCONTRADA",
      ],
      [
        "id repetido antes dos cônjuges iguais",
        { id: u.joaoMarta, conjuges: [p.joao, p.joao], tipo: "casamento" },
        "ID_DUPLICADO",
      ],
    ])("%s", (_, uniao, code) => {
      const arvore = familiaCarregada();
      expect(
        falhaSemMudar(arvore, () => {
          arvore.adicionarUniao(semTipo(uniao));
        }),
      ).toBe(code);
    });
  });

  describe("o que não bloqueia: são regras de validação (card 36)", () => {
    it("o mesmo casal em duas uniões, com ids diferentes: casaram de novo", () => {
      const arvore = familiaCarregada();
      const deNovo = idUniao("joao-marta-2");
      arvore.adicionarUniao({
        id: deNovo,
        conjuges: [p.marta, p.joao],
        tipo: "casamento",
        inicio: ano(2010),
      });

      expect(arvore.uniao(deNovo)).toBeDefined();
      // Cada pessoa uma vez, na ordem da primeira união (ADR 0003): Marta aparece uma vez
      expect(ids(arvore.conjuges(p.joao))).toEqual([p.marta, p.helena]);
      expect(ids(arvore.conjuges(p.marta))).toEqual([p.joao]);
      // A história completa fica em unioes()
      expect(arvore.unioes().filter((uniao) => uniao.conjuges.includes(p.marta))).toHaveLength(2);
    });

    it("removida a primeira união do casal, a pessoa vai para a posição da seguinte", () => {
      const arvore = familiaCarregada();
      arvore.adicionarUniao({
        id: idUniao("joao-marta-2"),
        conjuges: [p.joao, p.marta],
        tipo: "casamento",
        inicio: ano(2010),
      });
      arvore.removerUniao(u.joaoMarta);

      expect(ids(arvore.conjuges(p.joao))).toEqual([p.helena, p.marta]);
    });

    it("uma pessoa com duas uniões ao mesmo tempo", () => {
      const arvore = familiaCarregada();
      arvore.adicionarUniao({
        id: idUniao("ana-carlos"),
        conjuges: [p.ana, p.carlos],
        tipo: "casamento",
        inicio: ano(2010),
      });

      expect(ids(arvore.conjuges(p.ana))).toEqual([p.rafael, p.carlos]);
    });

    it("fim antes do inicio", () => {
      const arvore = familiaCarregada();
      const invertida: Uniao = {
        id: idUniao("davi-beatriz"),
        conjuges: [p.davi, p.beatriz],
        tipo: "uniao_estavel",
        inicio: ano(2020),
        fim: { data: ano(2010) },
      };
      arvore.adicionarUniao(invertida);

      expect(arvore.uniao(invertida.id)).toStrictEqual(invertida);
    });
  });
});

describe("atualizarUniao", () => {
  it("encerra Ana e Rafael com um fim em 2020", () => {
    const arvore = familiaCarregada();
    arvore.atualizarUniao(u.anaRafael, { fim: { data: ano(2020) } });

    expect(arvore.uniao(u.anaRafael)).toStrictEqual({
      id: u.anaRafael,
      conjuges: [p.ana, p.rafael],
      tipo: "uniao_estavel",
      inicio: ano(2005),
      fim: { data: ano(2020) },
    });
  });

  it("apagar o fim com undefined desfaz o encerramento", () => {
    const arvore = familiaCarregada();
    arvore.atualizarUniao(u.anaRafael, { fim: { data: ano(2020) } });
    arvore.atualizarUniao(u.anaRafael, { fim: undefined });

    expect(arvore.uniao(u.anaRafael)).not.toHaveProperty("fim");
    expect(arvore.uniao(u.anaRafael)).toStrictEqual(familia.unioes[6]);
  });

  it("apaga o inicio com undefined", () => {
    const arvore = familiaCarregada();
    arvore.atualizarUniao(u.joseRosa, { inicio: undefined });

    expect(arvore.uniao(u.joseRosa)).toStrictEqual({
      id: u.joseRosa,
      conjuges: [p.jose, p.rosa],
      tipo: "casamento",
    });
  });

  it("muda o tipo, sem mudar a posição nem os cônjuges", () => {
    const arvore = familiaCarregada();
    arvore.atualizarUniao(u.joaoMarta, { tipo: "uniao_estavel" });

    expect(arvore.unioes()[3]?.tipo).toBe("uniao_estavel");
    expect(ids(arvore.conjuges(p.joao))).toEqual([p.marta, p.helena]);
  });

  it("guarda um registro novo: o antigo não muda", () => {
    const arvore = familiaCarregada();
    const antes = arvore.uniao(u.anaRafael);
    arvore.atualizarUniao(u.anaRafael, { fim: {} });

    expect(antes).not.toHaveProperty("fim");
    expect(arvore.uniao(u.anaRafael)?.fim).toStrictEqual({});
  });

  it("uma união que não existe lança UNIAO_NAO_ENCONTRADA", () => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.atualizarUniao(inexistente, { fim: {} });
      }),
    ).toBe("UNIAO_NAO_ENCONTRADA");
  });

  it.each<[string, unknown]>([
    ["trocar os cônjuges, porque outro casal é outra união", { conjuges: [p.ana, p.carlos] }],
    ["mudar o id", { id: idUniao("ana-e-rafael") }],
    ["tipo: undefined, porque o tipo é obrigatório", { tipo: undefined }],
    ["tipo namoro", { tipo: "namoro" }],
    ["inicio com mês 13", { inicio: ano(2005, 13) }],
    ["fim que não é objeto", { fim: ano(2020) }],
    ["campo extra", { regime: "comunhão parcial" }],
    ["mudanças que não são objeto", null],
  ])("recusa %s com DADO_INVALIDO", (_, mudancas) => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        arvore.atualizarUniao(u.anaRafael, mudancas as MudancasNaUniao);
      }),
    ).toBe("DADO_INVALIDO");
  });
});

describe("removerUniao", () => {
  it("o casal some dos cônjuges um do outro, e a união some de unioes", () => {
    const arvore = familiaCarregada();
    arvore.removerUniao(u.anaRafael);

    expect(arvore.conjuges(p.ana)).toEqual([]);
    expect(arvore.conjuges(p.rafael)).toEqual([]);
    expect(arvore.uniao(u.anaRafael)).toBeUndefined();
    expect(arvore.unioes().map((uniao) => uniao.id)).not.toContain(u.anaRafael);
    expect(arvore.unioes()).toHaveLength(6);
  });

  it("remover uma das uniões de João deixa as outras", () => {
    const arvore = familiaCarregada();
    arvore.removerUniao(u.joaoMarta);

    expect(ids(arvore.conjuges(p.joao))).toEqual([p.helena]);
  });

  it.each<[string, (arvore: ReturnType<typeof familiaCarregada>, id: IdUniao) => void]>([
    [
      "remover",
      (arvore, id) => {
        arvore.removerUniao(id);
      },
    ],
    [
      "atualizar",
      (arvore, id) => {
        arvore.atualizarUniao(id, { fim: {} });
      },
    ],
  ])("%s uma união que não existe lança UNIAO_NAO_ENCONTRADA", (_, escrita) => {
    const arvore = familiaCarregada();
    expect(
      falhaSemMudar(arvore, () => {
        escrita(arvore, inexistente);
      }),
    ).toBe("UNIAO_NAO_ENCONTRADA");
  });

  it("removerPessoa usa o índice: sem a filiação e a união, Rafael sai", () => {
    const arvore = familiaCarregada();
    arvore.removerFiliacao(p.rafael, p.beatriz);
    expect(
      falhaSemMudar(arvore, () => {
        arvore.removerPessoa(p.rafael);
      }),
    ).toBe("PESSOA_COM_VINCULOS");

    arvore.removerUniao(u.anaRafael);
    arvore.removerPessoa(p.rafael);

    expect(arvore.temPessoa(p.rafael)).toBe(false);
  });
});
