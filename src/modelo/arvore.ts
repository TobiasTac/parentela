import type { OpcoesDeConsulta, PessoaNaGeracao } from "./consulta.js";
import type { DadosDaArvore, Filiacao, Pessoa, Uniao } from "./dados.js";
import type { IdPessoa, IdUniao } from "./ids.js";
import type { Mudancas } from "./mudancas.js";
import type { Parentesco } from "./parentesco.js";
import type { ProblemaDeValidacao } from "./relatorio.js";

/**
 * A árvore só com as consultas (ADR 0006). É o que as regras de validação recebem: nenhum plug-in
 * consegue mudar a árvore.
 *
 * Regra de ausência (ADR 0003): a busca por id devolve `undefined`, `temPessoa` devolve `false`, e
 * toda outra consulta com id que não existe lança `PESSOA_NAO_ENCONTRADA`. Lista vazia quer dizer
 * que a pessoa existe e não tem nada a listar.
 */
export interface ArvoreSoLeitura {
  /** A pessoa com esse id, ou `undefined` se não existir. */
  pessoa(id: IdPessoa): Pessoa | undefined;

  /** A união com esse id, ou `undefined` se não existir. */
  uniao(id: IdUniao): Uniao | undefined;

  /** Se existe uma pessoa com esse id. É a única consulta que aceita id inexistente. */
  temPessoa(id: IdPessoa): boolean;

  /** Todas as pessoas. */
  pessoas(): readonly Pessoa[];

  /** Todas as filiações guardadas, de qualquer tipo. */
  filiacoes(): readonly Filiacao[];

  /** Todas as uniões, inclusive as encerradas. */
  unioes(): readonly Uniao[];

  /**
   * Os genitores da pessoa, pela linhagem configurada ou pela das opções.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`
   */
  genitores(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly Pessoa[];

  /**
   * Os filhos da pessoa, pela linhagem configurada ou pela das opções.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`
   */
  filhos(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly Pessoa[];

  /**
   * Com quem a pessoa já teve união, inclusive as encerradas e as de viuvez (ADR 0003). Cada
   * pessoa aparece uma vez, na ordem da primeira união com ela. Para as datas, quantas vezes e se
   * a união continua, olhe `unioes()`.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`
   */
  conjuges(id: IdPessoa): readonly Pessoa[];

  /**
   * Os ancestrais, em ordem de geração (pais = 1, avós = 2). Cada um aparece uma vez, na geração
   * mais próxima.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`
   */
  ancestrais(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly PessoaNaGeracao[];

  /**
   * Os descendentes, em ordem de geração (filhos = 1, netos = 2). Cada um aparece uma vez, na
   * geração mais próxima.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`
   */
  descendentes(id: IdPessoa, opcoes?: OpcoesDeConsulta): readonly PessoaNaGeracao[];

  /**
   * Se `pessoa` descende de `ancestral`. A ordem é fácil de inverter: o primeiro argumento é o
   * descendente.
   *
   * @example
   * ```ts
   * arvore.descendeDe(lucas, rosa); // true: Lucas descende de Rosa
   * arvore.descendeDe(rosa, lucas); // false
   *
   * // Antes de ligar um genitor a um filho: se o genitor já descende do filho, seria um ciclo
   * if (arvore.descendeDe(genitor, filho)) return "Essa filiação formaria um ciclo.";
   * ```
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se alguma das duas não existir
   */
  descendeDe(pessoa: IdPessoa, ancestral: IdPessoa, opcoes?: OpcoesDeConsulta): boolean;

  /**
   * O grau de parentesco pelo Código Civil, ou `undefined` sem parentesco ou entre cônjuges.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se alguma das duas não existir
   */
  grau(de: IdPessoa, para: IdPessoa, opcoes?: OpcoesDeConsulta): number | undefined;

  /**
   * O que `para` é de `de`: `parentesco(lucas, rosa)` devolve "bisavó" (ADR 0008). Sem
   * parentesco, `undefined`; com mais de um, o mais próximo.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se alguma das duas não existir
   */
  parentesco(de: IdPessoa, para: IdPessoa, opcoes?: OpcoesDeConsulta): Parentesco | undefined;
}

/**
 * A árvore genealógica (ADR 0002). Criada por `criarArvore`, guarda os dados, os índices e a
 * configuração. As escritas mudam esta árvore no lugar.
 *
 * Chame os métodos pela própria árvore, como `arvore.validar()`. Copiar a árvore com spread
 * perde os métodos do protótipo, e desestruturar um método perde o vínculo com a instância.
 *
 * Toda escrita é atômica: valida tudo antes de mudar e, se lançar, a árvore fica como estava
 * (ADR 0005). Para não depender de `try/catch`, pergunte antes com `temPessoa` e `descendeDe`.
 */
export interface Arvore extends ArvoreSoLeitura {
  /** @throws {ErroParentela} `ID_DUPLICADO`, `DADO_INVALIDO` */
  adicionarPessoa(pessoa: Pessoa): void;

  /**
   * Muda só os campos informados; `undefined` explícito apaga um campo. O id não muda.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, `DADO_INVALIDO`
   */
  atualizarPessoa(id: IdPessoa, mudancas: Mudancas<Pessoa>): void;

  /**
   * Recusa remover quem ainda tem filiações ou uniões: nada some sem o app pedir.
   *
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, `PESSOA_COM_VINCULOS`
   */
  removerPessoa(id: IdPessoa): void;

  /**
   * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, `FILIACAO_DUPLICADA`, `CICLO`,
   * `DADO_INVALIDO`
   */
  adicionarFiliacao(filiacao: Filiacao): void;

  /**
   * Muda o `tipo` ou o `desde` da filiação; `{ desde: undefined }` apaga a data. Outro genitor ou
   * outro filho é outra filiação: remova esta e adicione a nova.
   *
   * @throws {ErroParentela} `FILIACAO_NAO_ENCONTRADA`, `DADO_INVALIDO`
   */
  atualizarFiliacao(
    genitor: IdPessoa,
    filho: IdPessoa,
    mudancas: Mudancas<Pick<Filiacao, "tipo" | "desde">>,
  ): void;

  /** @throws {ErroParentela} `FILIACAO_NAO_ENCONTRADA` */
  removerFiliacao(genitor: IdPessoa, filho: IdPessoa): void;

  /**
   * @throws {ErroParentela} `ID_DUPLICADO`, `PESSOA_NAO_ENCONTRADA`, `CONJUGES_IGUAIS`,
   * `DADO_INVALIDO`
   */
  adicionarUniao(uniao: Uniao): void;

  /**
   * Muda o `tipo`, o `inicio` ou o `fim`; `undefined` explícito apaga `inicio` ou `fim`. Encerrar
   * uma união é `atualizarUniao(id, { fim })`; `{ fim: undefined }` desfaz um fim cadastrado por
   * engano. O id e os cônjuges não mudam: outro casal é outra união.
   *
   * @throws {ErroParentela} `UNIAO_NAO_ENCONTRADA`, `DADO_INVALIDO`
   */
  atualizarUniao(id: IdUniao, mudancas: Mudancas<Pick<Uniao, "tipo" | "inicio" | "fim">>): void;

  /** @throws {ErroParentela} `UNIAO_NAO_ENCONTRADA` */
  removerUniao(id: IdUniao): void;

  /**
   * Roda as regras configuradas e devolve o relatório, em ordem estável (por regra e depois por
   * id). Nunca bloqueia nada.
   *
   * @throws {ErroParentela} `REGRA_FALHOU`, se uma regra lançar; o erro original fica em `cause`
   */
  validar(): readonly ProblemaDeValidacao[];

  /** A árvore como dado, no formato que `criarArvore` recebe (ADR 0004). */
  paraDados(): DadosDaArvore;
}
