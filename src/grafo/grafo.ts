import { ErroParentela } from "../erros/index.js";
import { problemasDaPessoa } from "../modelo/index.js";
import type {
  Arvore,
  DadosDaArvore,
  Filiacao,
  IdPessoa,
  Mudancas,
  Pessoa,
  Uniao,
} from "../modelo/index.js";
import { copiaCongelada } from "./copia.js";

/**
 * A parte da `Arvore` que o grafo já implementa: pessoas e `paraDados()`. Cresce a cada card até
 * ser a `Arvore` inteira, que a fachada de `criarArvore` monta.
 */
export type ArvoreDePessoas = Pick<
  Arvore,
  | "pessoa"
  | "temPessoa"
  | "pessoas"
  | "adicionarPessoa"
  | "atualizarPessoa"
  | "removerPessoa"
  | "paraDados"
>;

/** Lança o primeiro problema de formato, se houver. A escrita para antes de mudar qualquer coisa. */
function exigirPessoaValida(valor: unknown): asserts valor is Pessoa {
  const [problema] = problemasDaPessoa(valor, "pessoa");
  if (problema !== undefined) {
    throw new ErroParentela("DADO_INVALIDO", `${problema.onde}: ${problema.mensagem}`);
  }
}

class Grafo implements ArvoreDePessoas {
  /** Na ordem em que as pessoas entraram; atualizar não muda a posição. */
  readonly #pessoas = new Map<IdPessoa, Pessoa>();
  readonly #filiacoes: readonly Filiacao[];
  readonly #unioes: readonly Uniao[];

  constructor(dados: DadosDaArvore) {
    for (const pessoa of dados.pessoas) this.#pessoas.set(pessoa.id, copiaCongelada(pessoa));
    this.#filiacoes = copiaCongelada(dados.filiacoes);
    this.#unioes = copiaCongelada(dados.unioes);
  }

  pessoa(id: IdPessoa): Pessoa | undefined {
    return this.#pessoas.get(id);
  }

  temPessoa(id: IdPessoa): boolean {
    return this.#pessoas.has(id);
  }

  pessoas(): readonly Pessoa[] {
    return Object.freeze([...this.#pessoas.values()]);
  }

  adicionarPessoa(pessoa: Pessoa): void {
    exigirPessoaValida(pessoa);
    if (this.#pessoas.has(pessoa.id)) {
      throw new ErroParentela("ID_DUPLICADO", `Já existe uma pessoa com o id ${pessoa.id}.`);
    }
    this.#pessoas.set(pessoa.id, copiaCongelada(pessoa));
  }

  atualizarPessoa(id: IdPessoa, mudancas: Mudancas<Pessoa>): void {
    const atual = this.#exigirPessoa(id);
    if (!(typeof mudancas === "object" && (mudancas as unknown) !== null)) {
      throw new ErroParentela("DADO_INVALIDO", "As mudanças precisam ser um objeto.");
    }
    if (Object.hasOwn(mudancas, "id")) {
      throw new ErroParentela(
        "DADO_INVALIDO",
        "O id não muda: as filiações e as uniões apontam para ele.",
      );
    }

    // Campo ausente fica; `undefined` explícito apaga (ADR 0003). Monta o registro novo inteiro e
    // só troca o antigo depois de conferir.
    const nova = Object.fromEntries(
      Object.entries({ ...atual, ...mudancas }).filter(([, valor]) => valor !== undefined),
    );
    exigirPessoaValida(nova);
    this.#pessoas.set(id, copiaCongelada(nova));
  }

  removerPessoa(id: IdPessoa): void {
    this.#exigirPessoa(id);
    // Varre as listas; os índices por genitor e por filho chegam com as escritas de filiação.
    const filiacoes = this.#filiacoes.filter((f) => f.genitor === id || f.filho === id).length;
    const unioes = this.#unioes.filter((u) => u.conjuges.includes(id)).length;
    if (filiacoes + unioes > 0) {
      throw new ErroParentela(
        "PESSOA_COM_VINCULOS",
        `${id} ainda tem ${String(filiacoes)} filiação(ões) e ${String(unioes)} união(ões); ` +
          "remova os vínculos antes.",
      );
    }
    this.#pessoas.delete(id);
  }

  paraDados(): DadosDaArvore {
    return Object.freeze({
      pessoas: this.pessoas(),
      filiacoes: this.#filiacoes,
      unioes: this.#unioes,
    });
  }

  #exigirPessoa(id: IdPessoa): Pessoa {
    const pessoa = this.#pessoas.get(id);
    if (pessoa === undefined) {
      throw new ErroParentela("PESSOA_NAO_ENCONTRADA", `Não existe pessoa com o id ${String(id)}.`);
    }
    return pessoa;
  }
}

/**
 * Monta o grafo a partir de dados já conferidos. Não confere nada: quem recebe dados de fora é
 * `criarArvore`, que confere tudo antes de chamar esta função (ADR 0005).
 */
export function criarGrafo(dados: DadosDaArvore): ArvoreDePessoas {
  return new Grafo(dados);
}
