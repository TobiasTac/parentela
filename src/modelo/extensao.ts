import type { ArvoreSoLeitura } from "./arvore.js";
import type { Linhagem } from "./consulta.js";
import type { Relacao } from "./parentesco.js";
import type { Achado, Severidade } from "./relatorio.js";

/**
 * Dá o nome de uma relação (ADR 0006). A lib traz o `ptBR`; um app que só quer trocar alguns nomes
 * trata os casos dele e delega o resto ao `ptBR`.
 */
export type NomesDeParentesco = (relacao: Relacao) => string;

/**
 * Uma regra de validação (ADR 0006). As regras padrão e as do app entram pelo mesmo caminho; uma
 * regra do app com o id de uma regra padrão a substitui.
 *
 * Esta é uma interface que o app implementa: ela só cresce com membros opcionais.
 *
 * @example
 * ```ts
 * const todaPessoaTemNome: RegraDeValidacao = {
 *   id: "toda_pessoa_tem_nome",
 *   severidadePadrao: "erro",
 *   verificar(arvore) {
 *     return arvore.pessoas()
 *       .filter(pessoa => pessoa.nome === undefined)
 *       .map(pessoa => ({ mensagem: "Pessoa sem nome", pessoas: [pessoa.id] }));
 *   },
 * };
 * criarArvore(dados, { regras: [todaPessoaTemNome] });
 * ```
 *
 * Regras com opções são criadas por uma função, que guarda os parâmetros na implementação.
 *
 * @example
 * ```ts
 * function limiteDePessoas(opcoes: { readonly maximo: number }): RegraDeValidacao {
 *   return {
 *     id: "limite_de_pessoas",
 *     severidadePadrao: "aviso",
 *     verificar(arvore) {
 *       const pessoas = arvore.pessoas();
 *       return pessoas.length > opcoes.maximo
 *         ? [{ mensagem: "Limite de pessoas excedido", pessoas: pessoas.map(p => p.id) }]
 *         : [];
 *     },
 *   };
 * }
 * criarArvore(dados, { regras: [limiteDePessoas({ maximo: 50 })] });
 * ```
 */
export interface RegraDeValidacao {
  /** Identifica a regra no relatório e no mapa `severidades`. */
  readonly id: string;
  readonly severidadePadrao: Severidade;
  /** Lê a árvore e devolve o que encontrou. Lançar aqui vira `REGRA_FALHOU`. */
  verificar(arvore: ArvoreSoLeitura): readonly Achado[];
}

/** A configuração de uma árvore, dada uma vez em `criarArvore` (ADRs 0002 e 0006). */
export interface OpcoesDaArvore {
  /** Os nomes de parentesco. Padrão: `ptBR`. */
  readonly nomes?: NomesDeParentesco;
  /** As filiações que contam no cálculo. Padrão: `todasAsFiliacoes`. */
  readonly linhagem?: Linhagem;
  /** Regras além das padrão, ou que substituem uma padrão pelo id. */
  readonly regras?: readonly RegraDeValidacao[];
  /** Muda a severidade de uma regra pelo id. Id desconhecido é recusado com `OPCAO_INVALIDA`. */
  readonly severidades?: Readonly<Record<string, Severidade | "desligada">>;
  /**
   * Margem, em anos inteiros, do "por volta de". Padrão: 5, então "c. 1930" vai de 1925 a 1935.
   * Negativa ou fracionária é recusada com `OPCAO_INVALIDA`.
   */
  readonly toleranciaPorVoltaDe?: number;
}
