import type { ArvoreDoGrafo } from "../grafo/index.js";
import type {
  Arvore,
  ArvoreSoLeitura,
  DadosDaArvore,
  Filiacao,
  IdPessoa,
  IdUniao,
  Linhagem,
  Mudancas,
  NomesDeParentesco,
  OpcoesDaArvore,
  OpcoesDeConsulta,
  Parentesco,
  Pessoa,
  PessoaNaGeracao,
  ProblemaDeValidacao,
  Uniao,
} from "../modelo/index.js";
import {
  ancestrais,
  descendeDe,
  descendentes,
  grau,
  parentesco,
  ptBR,
  todasAsFiliacoes,
} from "../parentesco/index.js";
import { TOLERANCIA_POR_VOLTA_DE_PADRAO } from "../datas/index.js";
import { validarArvore } from "../validacao/index.js";

type ConfiguracaoDaValidacao = Parameters<typeof validarArvore>[1];

/**
 * A `Arvore` que `criarArvore` devolve (ADR 0002, Facade). Junta o grafo, o parentesco e a
 * validação, e aplica as opções da criação. Não é exportada: o app só conhece a interface.
 *
 * As escritas e as consultas de registros vão direto ao grafo. As consultas que seguem filiações
 * recebem sempre uma linhagem explícita: a da chamada, senão a da árvore, senão
 * `todasAsFiliacoes` (ADR 0006).
 */
export class Fachada implements Arvore {
  readonly #grafo: ArvoreDoGrafo;
  readonly #linhagem: Linhagem;
  readonly #nomes: NomesDeParentesco;
  readonly #validacao: ConfiguracaoDaValidacao;
  /** O que as regras de validação recebem: só as consultas, nunca a própria fachada. */
  readonly #leitura: ArvoreSoLeitura;

  constructor(grafo: ArvoreDoGrafo, opcoes: OpcoesDaArvore) {
    this.#grafo = grafo;
    this.#linhagem = opcoes.linhagem ?? todasAsFiliacoes;
    this.#nomes = opcoes.nomes ?? ptBR;
    // Cópias: mudar a lista de regras ou o mapa de severidades depois não muda esta árvore
    this.#validacao = {
      regras: Object.freeze([...(opcoes.regras ?? [])]),
      severidades: Object.freeze({ ...opcoes.severidades }),
      toleranciaPorVoltaDe: opcoes.toleranciaPorVoltaDe ?? TOLERANCIA_POR_VOLTA_DE_PADRAO,
    };
    this.#leitura = Object.freeze<ArvoreSoLeitura>({
      pessoa: (id) => this.pessoa(id),
      uniao: (id) => this.uniao(id),
      temPessoa: (id) => this.temPessoa(id),
      pessoas: () => this.pessoas(),
      filiacoes: () => this.filiacoes(),
      unioes: () => this.unioes(),
      genitores: (id, consulta) => this.genitores(id, consulta),
      filhos: (id, consulta) => this.filhos(id, consulta),
      conjuges: (id) => this.conjuges(id),
      ancestrais: (id, consulta) => this.ancestrais(id, consulta),
      descendentes: (id, consulta) => this.descendentes(id, consulta),
      descendeDe: (pessoa, ancestral, consulta) => this.descendeDe(pessoa, ancestral, consulta),
      grau: (de, para, consulta) => this.grau(de, para, consulta),
      parentesco: (de, para, consulta) => this.parentesco(de, para, consulta),
    });
  }

  // Consultas de registros: direto ao grafo

  pessoa(id: IdPessoa): Pessoa | undefined {
    return this.#grafo.pessoa(id);
  }

  uniao(id: IdUniao): Uniao | undefined {
    return this.#grafo.uniao(id);
  }

  temPessoa(id: IdPessoa): boolean {
    return this.#grafo.temPessoa(id);
  }

  pessoas(): readonly Pessoa[] {
    return this.#grafo.pessoas();
  }

  filiacoes(): readonly Filiacao[] {
    return this.#grafo.filiacoes();
  }

  unioes(): readonly Uniao[] {
    return this.#grafo.unioes();
  }

  conjuges(id: IdPessoa): readonly Pessoa[] {
    return this.#grafo.conjuges(id);
  }

  // Consultas que seguem filiações: com a linhagem resolvida

  genitores(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly Pessoa[] {
    return this.#grafo.genitores(id, this.#consulta(opcoes));
  }

  filhos(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly Pessoa[] {
    return this.#grafo.filhos(id, this.#consulta(opcoes));
  }

  ancestrais(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly PessoaNaGeracao[] {
    return ancestrais(this.#grafo, id, this.#consulta(opcoes));
  }

  descendentes(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly PessoaNaGeracao[] {
    return descendentes(this.#grafo, id, this.#consulta(opcoes));
  }

  descendeDe(pessoa: IdPessoa, ancestral: IdPessoa, opcoes?: OpcoesDeConsulta): boolean {
    return descendeDe(this.#grafo, pessoa, ancestral, this.#consulta(opcoes));
  }

  grau(de: IdPessoa, para: IdPessoa, opcoes?: OpcoesDeConsulta): number | undefined {
    return grau(this.#grafo, de, para, this.#consulta(opcoes));
  }

  parentesco(de: IdPessoa, para: IdPessoa, opcoes?: OpcoesDeConsulta): Parentesco | undefined {
    return parentesco(this.#grafo, de, para, this.#consulta(opcoes), this.#nomes);
  }

  // Escritas: direto ao grafo, que confere tudo antes de mudar

  adicionarPessoa(pessoa: Pessoa): void {
    this.#grafo.adicionarPessoa(pessoa);
  }

  atualizarPessoa(id: IdPessoa, mudancas: Mudancas<Pessoa>): void {
    this.#grafo.atualizarPessoa(id, mudancas);
  }

  removerPessoa(id: IdPessoa): void {
    this.#grafo.removerPessoa(id);
  }

  adicionarFiliacao(filiacao: Filiacao): void {
    this.#grafo.adicionarFiliacao(filiacao);
  }

  atualizarFiliacao(
    genitor: IdPessoa,
    filho: IdPessoa,
    mudancas: Mudancas<Pick<Filiacao, "tipo" | "desde">>,
  ): void {
    this.#grafo.atualizarFiliacao(genitor, filho, mudancas);
  }

  removerFiliacao(genitor: IdPessoa, filho: IdPessoa): void {
    this.#grafo.removerFiliacao(genitor, filho);
  }

  adicionarUniao(uniao: Uniao): void {
    this.#grafo.adicionarUniao(uniao);
  }

  atualizarUniao(id: IdUniao, mudancas: Mudancas<Pick<Uniao, "tipo" | "inicio" | "fim">>): void {
    this.#grafo.atualizarUniao(id, mudancas);
  }

  removerUniao(id: IdUniao): void {
    this.#grafo.removerUniao(id);
  }

  // Validação e dados

  validar(): readonly ProblemaDeValidacao[] {
    return validarArvore(this.#leitura, this.#validacao);
  }

  paraDados(): DadosDaArvore {
    return this.#grafo.paraDados();
  }

  #consulta(opcoes: OpcoesDeConsulta | undefined): OpcoesDeConsulta {
    return { linhagem: opcoes?.linhagem ?? this.#linhagem };
  }
}
