import type { Sexo, TipoUniao } from "./dados.js";
import type { IdPessoa } from "./ids.js";

/** O genitor de `de` por onde passa o caminho do parentesco. */
export type Lado = "paterno" | "materno";

/** Irmãos com os dois genitores em comum ou com só um (Código Civil, art. 1.841). */
export type Ligacao = "bilateral" | "unilateral";

/** A situação da união: vigente, encerrada (tem `fim`) ou terminada em viuvez. */
export type SituacaoDaUniao = "vigente" | "encerrada" | "viuvez";

/**
 * O que `para` é de `de`, sem depender de idioma (ADR 0008). É a entrada dos nomes de parentesco.
 * Os quatro tipos são fechados: um tipo novo é mudança major.
 */
export type Relacao =
  | { readonly tipo: "mesma_pessoa" }
  | {
      readonly tipo: "sangue";
      /** Gerações de `de` até o ancestral comum. */
      readonly subida: number;
      /** Gerações do ancestral comum até `para`. */
      readonly descida: number;
      /** O sexo de `para`. */
      readonly sexo?: Sexo;
      /** O genitor de `de` por onde o caminho passa; só com sexo feminino ou masculino. */
      readonly lado?: Lado;
      /** Só em colaterais, e só quando os dados permitem afirmar. */
      readonly ligacao?: Ligacao;
    }
  | {
      readonly tipo: "conjuge";
      readonly sexo?: Sexo;
      readonly uniao: TipoUniao;
      readonly situacao: SituacaoDaUniao;
    }
  | {
      readonly tipo: "afinidade";
      /**
       * `"parente_do_conjuge"`: `para` é parente do cônjuge de `de` (sogra, enteado, cunhado).
       * `"conjuge_do_parente"`: `para` é cônjuge de um parente de `de` (madrasta, genro, cunhado).
       */
      readonly forma: "parente_do_conjuge" | "conjuge_do_parente";
      /** Medida entre `de` e o parente envolvido. */
      readonly subida: number;
      readonly descida: number;
      readonly sexo?: Sexo;
      /** A situação da união que cria a afinidade. */
      readonly situacao: SituacaoDaUniao;
    };

/** O resultado de `parentesco(de, para)`: o nome para mostrar e os dados para decidir (ADR 0008). */
export interface Parentesco {
  /** Dos nomes de parentesco configurados na árvore (ADR 0006). */
  readonly nome: string;
  readonly relacao: Relacao;
  /** Pelo Código Civil (art. 1.594); ausente entre cônjuges. */
  readonly grau?: number;
  /** Se a lei reconhece o parentesco: linha reta, colateral até o 4º grau, afinidade do art. 1.595. */
  readonly parenteNaLei: boolean;
  /** De `de` até `para`. */
  readonly caminho: readonly IdPessoa[];
}
