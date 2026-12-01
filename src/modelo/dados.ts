import type { DataIncerta } from "../datas/index.js";
import type { IdPessoa, IdUniao } from "./ids.js";
import type { Json } from "./json.js";

/**
 * Como a pessoa é tratada; só serve para escolher a palavra (tia ou tio). `"outro"` é para quem se
 * sabe que não é tratado por nenhum dos dois; sem o campo, não se sabe (ADR 0004).
 */
export type Sexo = "feminino" | "masculino" | "outro";

/** O tipo do vínculo entre genitor e filho. Por padrão, o cálculo trata os três igual. */
export type TipoFiliacao = "biologica" | "adotiva" | "socioafetiva";

/** O tipo da união. Namoro não é união: não gera afinidade (Código Civil, art. 1.595). */
export type TipoUniao = "casamento" | "uniao_estavel";

/**
 * Uma pessoa (ou um animal, no rebanho). Só o id é obrigatório: campo ausente quer dizer
 * desconhecido.
 */
export interface Pessoa {
  readonly id: IdPessoa;
  readonly nome?: string;
  readonly sexo?: Sexo;
  readonly nascimento?: DataIncerta;
  /** `{}` diz que a pessoa morreu sem data conhecida; sem o campo, está viva ou não se sabe. */
  readonly falecimento?: { readonly data?: DataIncerta };
  /** Dados que só o app usa. A lib guarda e devolve, sem ler, validar nem alterar. */
  readonly extras?: Readonly<Record<string, Json>>;
}

/** O vínculo entre um genitor e um filho. Não tem id: o par genitor e filho o identifica. */
export interface Filiacao {
  readonly genitor: IdPessoa;
  readonly filho: IdPessoa;
  readonly tipo: TipoFiliacao;
  /** A data da adoção ou do reconhecimento. */
  readonly desde?: DataIncerta;
}

/**
 * Um casamento ou uma união estável. Os cônjuges são um par sem papéis. A união não é apagada
 * quando termina; sem `fim` e com um cônjuge falecido, terminou em viuvez.
 */
export interface Uniao {
  readonly id: IdUniao;
  readonly conjuges: readonly [IdPessoa, IdPessoa];
  readonly tipo: TipoUniao;
  readonly inicio?: DataIncerta;
  /** O fim é um evento: `{}` diz que a união terminou sem data conhecida. */
  readonly fim?: { readonly data?: DataIncerta };
}

/**
 * A árvore como dado: o JSON que o app guarda e envia (ADR 0004). É o que `paraDados()` devolve.
 * `criarArvore` recebe `unknown` e confere tudo, então dados de fora não precisam deste tipo.
 */
export interface DadosDaArvore {
  readonly pessoas: readonly Pessoa[];
  readonly filiacoes: readonly Filiacao[];
  readonly unioes: readonly Uniao[];
}
