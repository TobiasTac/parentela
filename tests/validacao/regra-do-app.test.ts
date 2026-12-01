import { describe, expect, it } from "vitest";
import { ano, criarArvore, ErroParentela, idPessoa, idUniao, porVoltaDe } from "../../src/index.js";
import type { Arvore, DadosDaArvore, OpcoesDaArvore, RegraDeValidacao } from "../../src/index.js";

// Dados escritos como um app os passaria. Este teste usa apenas a entrada pública do pacote.
const pessoas = [
  ["jose", "José", 1925],
  ["rosa", "Rosa", 1930],
  ["antonio", "Antônio", 1927],
  ["benedita", "Benedita", 1929],
  ["francisca", "Francisca", 1952],
  ["joao", "João", 1955],
  ["pedro", "Pedro", 1950],
  ["marta", "Marta", 1957],
  ["helena", "Helena", 1962],
  ["maria", "Maria", 1975],
  ["tiago", "Tiago", 1990],
  ["ana", "Ana", 1980],
  ["davi", "Davi", 1992],
  ["carlos", "Carlos", 1973],
  ["rafael", "Rafael", 1978],
  ["lucas", "Lucas", 2003],
  ["beatriz", "Beatriz", 2008],
] as const;
const paresBiologicos = [
  ["jose", "francisca"],
  ["rosa", "francisca"],
  ["jose", "joao"],
  ["rosa", "joao"],
  ["antonio", "pedro"],
  ["benedita", "pedro"],
  ["francisca", "maria"],
  ["pedro", "maria"],
  ["joao", "ana"],
  ["marta", "ana"],
  ["joao", "semnome"],
  ["marta", "semnome"],
  ["joao", "davi"],
  ["helena", "davi"],
  ["maria", "lucas"],
  ["carlos", "lucas"],
  ["ana", "beatriz"],
  ["rafael", "beatriz"],
] as const;
const casais = [
  ["jose", "rosa"],
  ["antonio", "benedita"],
  ["pedro", "francisca"],
  ["joao", "marta"],
  ["joao", "helena"],
  ["carlos", "maria"],
  ["ana", "rafael"],
] as const;
const dados: DadosDaArvore = {
  pessoas: [
    ...pessoas.map(([id, nome, nascimento]) => ({
      id: idPessoa(id),
      nome,
      nascimento: id === "rosa" ? porVoltaDe(nascimento) : ano(nascimento),
    })),
    { id: idPessoa("semnome") },
  ],
  filiacoes: [
    ...paresBiologicos.map(([genitor, filho]) => ({
      genitor: idPessoa(genitor),
      filho: idPessoa(filho),
      tipo: "biologica" as const,
    })),
    ...["francisca", "pedro"].map((genitor) => ({
      genitor: idPessoa(genitor),
      filho: idPessoa("tiago"),
      tipo: "adotiva" as const,
      desde: ano(1992),
    })),
  ],
  unioes: casais.map(([a, b]) => ({
    id: idUniao(a + "-" + b),
    conjuges: [idPessoa(a), idPessoa(b)],
    tipo: "casamento",
  })),
};
const todaPessoaTemNome: RegraDeValidacao = {
  id: "toda_pessoa_tem_nome",
  severidadePadrao: "erro",
  verificar(arvore) {
    expect("adicionarPessoa" in arvore).toBe(false);
    expect("atualizarPessoa" in arvore).toBe(false);
    expect("removerPessoa" in arvore).toBe(false);
    return arvore
      .pessoas()
      .filter((pessoa) => pessoa.nome === undefined)
      .map((pessoa) => ({ mensagem: "Pessoa sem nome", pessoas: [pessoa.id] }));
  },
};
function carregar(opcoes: OpcoesDaArvore, entrada = dados): Arvore {
  const resultado = criarArvore(entrada, opcoes);
  if (!resultado.ok) throw new Error(JSON.stringify(resultado.problemas));
  return resultado.valor;
}
const problemaDoApp = {
  regra: "toda_pessoa_tem_nome",
  severidade: "erro",
  mensagem: "Pessoa sem nome",
  pessoas: [idPessoa("semnome")],
};

describe("regra escrita pelo app usando apenas o pacote", () => {
  it("recebe só leitura e aparece no relatório sem mudar a árvore", () => {
    const arvore = carregar({ regras: [todaPessoaTemNome] });
    const antes = arvore.paraDados();
    expect(arvore.validar()).toEqual([problemaDoApp]);
    expect(arvore.paraDados()).toEqual(antes);
  });
  it("aplica a severidade configurada pelo app", () => {
    const arvore = carregar({
      regras: [todaPessoaTemNome],
      severidades: { toda_pessoa_tem_nome: "aviso" },
    });
    expect(arvore.validar()).toEqual([{ ...problemaDoApp, severidade: "aviso" }]);
  });
  it("envolve a falha da regra em REGRA_FALHOU com a causa original", () => {
    const original = new Error("Falha na regra do app");
    const arvore = carregar({
      regras: [
        {
          id: "regra_falha",
          severidadePadrao: "erro",
          verificar() {
            throw original;
          },
        },
      ],
    });
    const antes = arvore.paraDados();
    expect(() => arvore.validar()).toThrow(ErroParentela);
    try {
      arvore.validar();
    } catch (erro) {
      expect(erro).toMatchObject({ code: "REGRA_FALHOU", cause: original });
      expect(erro instanceof ErroParentela && erro.message).toContain("regra_falha");
    }
    expect(arvore.paraDados()).toEqual(antes);
  });
  it("convive com as padrão em ordem estável", () => {
    const entrada: DadosDaArvore = {
      ...dados,
      pessoas: dados.pessoas.map((pessoa) =>
        pessoa.id === idPessoa("maria") ? { ...pessoa, nascimento: ano(1950) } : pessoa,
      ),
    };
    const arvore = carregar({ regras: [todaPessoaTemNome] }, entrada);
    const esperado = [
      {
        regra: "genitor_nasce_antes_do_filho",
        severidade: "erro",
        mensagem: "Francisca não nasceu antes de Maria.",
        pessoas: [idPessoa("maria"), idPessoa("francisca")],
      },
      {
        regra: "genitor_nasce_antes_do_filho",
        severidade: "aviso",
        mensagem: "É possível, mas não certo, que Pedro não tenha nascido antes de Maria.",
        pessoas: [idPessoa("maria"), idPessoa("pedro")],
      },
      problemaDoApp,
    ];
    expect(arvore.validar()).toEqual(esperado);
    expect(arvore.validar()).toEqual(esperado);
  });
});
