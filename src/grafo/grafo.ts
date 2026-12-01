import { ErroParentela } from "../erros/index.js";
import type { ProblemaNosDados } from "../erros/index.js";
import { problemasDaFiliacao, problemasDaPessoa, problemasDaUniao } from "../modelo/index.js";
import type {
  Arvore,
  DadosDaArvore,
  Filiacao,
  IdPessoa,
  IdUniao,
  Mudancas,
  OpcoesDeConsulta,
  Pessoa,
  Uniao,
} from "../modelo/index.js";
import { copiaCongelada } from "./copia.js";
import { IndiceDeFiliacoes } from "./filiacoes.js";
import { IndiceDeUnioes } from "./unioes.js";

/**
 * A parte da `Arvore` que o grafo já implementa: pessoas, filiações, uniões e `paraDados()`. Cresce
 * a cada card até ser a `Arvore` inteira, que a fachada de `criarArvore` monta.
 */
export type ArvoreDoGrafo = Pick<
  Arvore,
  | "pessoa"
  | "temPessoa"
  | "pessoas"
  | "filiacoes"
  | "uniao"
  | "unioes"
  | "genitores"
  | "filhos"
  | "conjuges"
  | "adicionarPessoa"
  | "atualizarPessoa"
  | "removerPessoa"
  | "adicionarFiliacao"
  | "atualizarFiliacao"
  | "removerFiliacao"
  | "adicionarUniao"
  | "atualizarUniao"
  | "removerUniao"
  | "paraDados"
>;

/** Lança o primeiro problema de formato, se houver. A escrita para antes de mudar qualquer coisa. */
function exigirSemProblemas(problemas: readonly ProblemaNosDados[]): void {
  const [problema] = problemas;
  if (problema !== undefined) {
    throw new ErroParentela("DADO_INVALIDO", `${problema.onde}: ${problema.mensagem}`);
  }
}

function exigirPessoaValida(valor: unknown): asserts valor is Pessoa {
  exigirSemProblemas(problemasDaPessoa(valor, "pessoa"));
}

function exigirFiliacaoValida(valor: unknown): asserts valor is Filiacao {
  exigirSemProblemas(problemasDaFiliacao(valor, "filiacao"));
}

function exigirUniaoValida(valor: unknown): asserts valor is Uniao {
  exigirSemProblemas(problemasDaUniao(valor, "uniao"));
}

/** Confere que as mudanças são um objeto e só trazem os campos permitidos. */
function exigirMudancas(
  mudancas: unknown,
  permitidos: readonly string[],
  dica: string,
): asserts mudancas is object {
  if (typeof mudancas !== "object" || mudancas === null) {
    throw new ErroParentela("DADO_INVALIDO", "As mudanças precisam ser um objeto.");
  }
  for (const campo of Object.keys(mudancas)) {
    if (!permitidos.includes(campo)) {
      throw new ErroParentela("DADO_INVALIDO", `${campo} não muda: ${dica}`);
    }
  }
}

/** `tipo: undefined` apagaria um campo obrigatório: o tipo muda, mas não some. */
function exigirTipoMantido(mudancas: object, registro: string): void {
  if (Object.hasOwn(mudancas, "tipo") && (mudancas as { tipo?: unknown }).tipo === undefined) {
    throw new ErroParentela(
      "DADO_INVALIDO",
      `O tipo ${registro} é obrigatório e não pode ser apagado.`,
    );
  }
}

/**
 * Junta o registro atual com as mudanças: campo ausente fica, `undefined` explícito apaga
 * (ADR 0003). Não confere nada; quem chama confere o registro novo inteiro antes de guardar.
 */
function aplicar(atual: object, mudancas: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries({ ...atual, ...mudancas }).filter(([, valor]) => valor !== undefined),
  );
}

/** Todas as filiações contam, até o card 13 trazer `todasAsFiliacoes` como padrão da árvore. */
const todas = (filiacoes: readonly Filiacao[]): readonly Filiacao[] => filiacoes;

class Grafo implements ArvoreDoGrafo {
  /** Na ordem em que as pessoas entraram; atualizar não muda a posição. */
  readonly #pessoas = new Map<IdPessoa, Pessoa>();
  readonly #filiacoes = new IndiceDeFiliacoes();
  readonly #unioes = new IndiceDeUnioes();

  constructor(dados: DadosDaArvore) {
    for (const pessoa of dados.pessoas) this.#pessoas.set(pessoa.id, copiaCongelada(pessoa));
    for (const filiacao of dados.filiacoes) this.#filiacoes.guardar(copiaCongelada(filiacao));
    for (const uniao of dados.unioes) this.#unioes.guardar(copiaCongelada(uniao));
  }

  // Consultas de pessoas

  pessoa(id: IdPessoa): Pessoa | undefined {
    return this.#pessoas.get(id);
  }

  temPessoa(id: IdPessoa): boolean {
    return this.#pessoas.has(id);
  }

  pessoas(): readonly Pessoa[] {
    return Object.freeze([...this.#pessoas.values()]);
  }

  // Consultas de união

  uniao(id: IdUniao): Uniao | undefined {
    return this.#unioes.obter(id);
  }

  unioes(): readonly Uniao[] {
    return Object.freeze(this.#unioes.todas());
  }

  conjuges(id: IdPessoa): readonly Pessoa[] {
    this.#exigirPessoa(id);
    // Todas as uniões, inclusive as encerradas e as de viuvez, e cada pessoa uma vez (ADR 0003).
    // O Set guarda a posição de quem entrou primeiro: a ordem é a da primeira união.
    const outros = new Set(
      this.#unioes.daPessoa(id).map(({ conjuges: [a, b] }) => (a === id ? b : a)),
    );
    return Object.freeze([...outros].map((outro) => this.#exigirPessoa(outro)));
  }

  // Consultas de filiação

  filiacoes(): readonly Filiacao[] {
    return Object.freeze(this.#filiacoes.todas());
  }

  genitores(id: IdPessoa, opcoes: OpcoesDeConsulta = {}): readonly Pessoa[] {
    this.#exigirPessoa(id);
    const contam = this.#pelaLinhagem(this.#filiacoes.comoFilho(id), opcoes);
    return Object.freeze(contam.map((f) => this.#exigirPessoa(f.genitor)));
  }

  filhos(id: IdPessoa, opcoes: OpcoesDeConsulta = {}): readonly Pessoa[] {
    this.#exigirPessoa(id);
    const contam = this.#pelaLinhagem(this.#filiacoes.comoGenitor(id), opcoes);
    return Object.freeze(contam.map((f) => this.#exigirPessoa(f.filho)));
  }

  // Escritas de pessoas

  adicionarPessoa(pessoa: Pessoa): void {
    exigirPessoaValida(pessoa);
    if (this.#pessoas.has(pessoa.id)) {
      throw new ErroParentela("ID_DUPLICADO", `Já existe uma pessoa com o id ${pessoa.id}.`);
    }
    this.#pessoas.set(pessoa.id, copiaCongelada(pessoa));
  }

  atualizarPessoa(id: IdPessoa, mudancas: Mudancas<Pessoa>): void {
    const atual = this.#exigirPessoa(id);
    exigirMudancas(
      mudancas,
      ["id", "nome", "sexo", "nascimento", "falecimento", "extras"],
      "a pessoa não tem esse campo; use extras para dados do app.",
    );
    if (Object.hasOwn(mudancas, "id")) {
      throw new ErroParentela(
        "DADO_INVALIDO",
        "O id não muda: as filiações e as uniões apontam para ele.",
      );
    }
    const nova = aplicar(atual, mudancas);
    exigirPessoaValida(nova);
    this.#pessoas.set(id, copiaCongelada(nova));
  }

  removerPessoa(id: IdPessoa): void {
    this.#exigirPessoa(id);
    const filiacoes = this.#filiacoes.quantasDe(id);
    const unioes = this.#unioes.quantasDe(id);
    if (filiacoes + unioes > 0) {
      throw new ErroParentela(
        "PESSOA_COM_VINCULOS",
        `${id} ainda tem ${String(filiacoes)} filiação(ões) e ${String(unioes)} união(ões); ` +
          "remova os vínculos antes.",
      );
    }
    this.#pessoas.delete(id);
  }

  // Escritas de filiação

  adicionarFiliacao(filiacao: Filiacao): void {
    exigirFiliacaoValida(filiacao);
    const { genitor, filho } = filiacao;
    this.#exigirPessoa(genitor);
    this.#exigirPessoa(filho);
    if (this.#filiacoes.obter(genitor, filho) !== undefined) {
      throw new ErroParentela(
        "FILIACAO_DUPLICADA",
        `${genitor} já é genitor de ${filho}; para mudar o tipo ou o desde, use atualizarFiliacao.`,
      );
    }
    // Ignora a linhagem: um ciclo por adoção também é ciclo (ADR 0006).
    const caminho = this.#filiacoes.descendencia(filho, genitor);
    if (caminho !== undefined) {
      throw new ErroParentela(
        "CICLO",
        genitor === filho
          ? `${genitor} não pode ser genitor de si mesmo.`
          : `${genitor} não pode ser genitor de ${filho}, porque descende dele: ${caminho.join(" → ")}.`,
        { detalhes: { caminho: Object.freeze([...caminho]) } },
      );
    }
    this.#filiacoes.guardar(copiaCongelada(filiacao));
  }

  atualizarFiliacao(
    genitor: IdPessoa,
    filho: IdPessoa,
    mudancas: Mudancas<Pick<Filiacao, "tipo" | "desde">>,
  ): void {
    const atual = this.#exigirFiliacao(genitor, filho);
    exigirMudancas(
      mudancas,
      ["tipo", "desde"],
      "outro genitor ou outro filho é outra filiação; remova esta e adicione a nova.",
    );
    exigirTipoMantido(mudancas, "da filiação");
    const nova = aplicar(atual, mudancas);
    exigirFiliacaoValida(nova);
    this.#filiacoes.guardar(copiaCongelada(nova));
  }

  removerFiliacao(genitor: IdPessoa, filho: IdPessoa): void {
    this.#exigirFiliacao(genitor, filho);
    this.#filiacoes.remover(genitor, filho);
  }

  // Escritas de união

  adicionarUniao(uniao: Uniao): void {
    exigirUniaoValida(uniao);
    const {
      id,
      conjuges: [a, b],
    } = uniao;
    this.#exigirPessoa(a);
    this.#exigirPessoa(b);
    if (this.#unioes.obter(id) !== undefined) {
      throw new ErroParentela("ID_DUPLICADO", `Já existe uma união com o id ${id}.`);
    }
    if (a === b) {
      throw new ErroParentela("CONJUGES_IGUAIS", `${a} não pode ter uma união consigo mesmo.`);
    }
    this.#unioes.guardar(copiaCongelada(uniao));
  }

  atualizarUniao(id: IdUniao, mudancas: Mudancas<Pick<Uniao, "tipo" | "inicio" | "fim">>): void {
    const atual = this.#exigirUniao(id);
    exigirMudancas(
      mudancas,
      ["tipo", "inicio", "fim"],
      "outro casal é outra união; remova esta e adicione a nova.",
    );
    exigirTipoMantido(mudancas, "da união");
    const nova = aplicar(atual, mudancas);
    exigirUniaoValida(nova);
    this.#unioes.guardar(copiaCongelada(nova));
  }

  removerUniao(id: IdUniao): void {
    this.#exigirUniao(id);
    this.#unioes.remover(id);
  }

  paraDados(): DadosDaArvore {
    return Object.freeze({
      pessoas: this.pessoas(),
      filiacoes: this.filiacoes(),
      unioes: this.unioes(),
    });
  }

  // Apoio

  #exigirPessoa(id: IdPessoa): Pessoa {
    const pessoa = this.#pessoas.get(id);
    if (pessoa === undefined) {
      throw new ErroParentela("PESSOA_NAO_ENCONTRADA", `Não existe pessoa com o id ${String(id)}.`);
    }
    return pessoa;
  }

  #exigirFiliacao(genitor: IdPessoa, filho: IdPessoa): Filiacao {
    const filiacao = this.#filiacoes.obter(genitor, filho);
    if (filiacao === undefined) {
      throw new ErroParentela(
        "FILIACAO_NAO_ENCONTRADA",
        `${String(genitor)} não é genitor de ${String(filho)}.`,
      );
    }
    return filiacao;
  }

  #exigirUniao(id: IdUniao): Uniao {
    const uniao = this.#unioes.obter(id);
    if (uniao === undefined) {
      throw new ErroParentela("UNIAO_NAO_ENCONTRADA", `Não existe união com o id ${String(id)}.`);
    }
    return uniao;
  }

  /**
   * As filiações que contam pela linhagem. A linhagem do app só pode tirar filiações: o que ela
   * devolver e não estava na lista é ignorado, e a ordem continua a de inserção.
   */
  #pelaLinhagem(filiacoes: readonly Filiacao[], opcoes: OpcoesDeConsulta): readonly Filiacao[] {
    const linhagem = opcoes.linhagem ?? todas;
    const contam = new Set(linhagem(filiacoes));
    return filiacoes.filter((f) => contam.has(f));
  }
}

/**
 * Monta o grafo a partir de dados já conferidos. Não confere nada: quem recebe dados de fora é
 * `criarArvore`, que confere tudo antes de chamar esta função (ADR 0005).
 */
export function criarGrafo(dados: DadosDaArvore): ArvoreDoGrafo {
  return new Grafo(dados);
}
