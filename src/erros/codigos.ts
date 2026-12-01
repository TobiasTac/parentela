/**
 * Os códigos de erro da Parentela (ADR 0005). O app decide pelo código, nunca pela mensagem.
 *
 * Códigos novos podem surgir em versões minor: um `switch` sobre `CodigoDeErro` precisa de um caso
 * padrão.
 */
export type CodigoDeErro =
  /** Pessoa ou união com um id que já existe. */
  | "ID_DUPLICADO"
  /** Consulta, filiação ou união com um id de pessoa que não existe. */
  | "PESSOA_NAO_ENCONTRADA"
  /** Atualizar ou remover uma união que não existe. */
  | "UNIAO_NAO_ENCONTRADA"
  /** Atualizar ou remover uma filiação que não existe. */
  | "FILIACAO_NAO_ENCONTRADA"
  /** Filiação que faria alguém ser ancestral de si mesmo. */
  | "CICLO"
  /** O mesmo par de genitor e filho duas vezes. */
  | "FILIACAO_DUPLICADA"
  /** União de uma pessoa com ela mesma. */
  | "CONJUGES_IGUAIS"
  /** Remover uma pessoa que ainda tem filiações ou uniões. */
  | "PESSOA_COM_VINCULOS"
  /** Campo fora do formato: mês 13, tipo desconhecido, "entre" invertido, id vazio. */
  | "DADO_INVALIDO"
  /** Opção de configuração errada, como id de regra desconhecido ou tolerância negativa. */
  | "OPCAO_INVALIDA"
  /** Uma regra de validação lançou um erro; o original fica em `cause`. */
  | "REGRA_FALHOU";
