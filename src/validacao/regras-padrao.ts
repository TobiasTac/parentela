import type { OpcoesDeComparacao } from "../datas/index.js";
import type { RegraDeValidacao } from "../modelo/index.js";
import { adocaoDepoisDoNascimento } from "./regras/adocao-depois-do-nascimento.js";
import { falecimentoDepoisDoNascimento } from "./regras/falecimento-depois-do-nascimento.js";
import { genitorNasceAntesDoFilho } from "./regras/genitor-nasce-antes-do-filho.js";
import { noMaximoDoisGenitoresBiologicos } from "./regras/no-maximo-dois-genitores-biologicos.js";

/** Cria as quatro regras P0 com a tolerância da árvore. Sem configuração, as datas usam 5 anos. */
export function regrasPadrao(opcoes: OpcoesDeComparacao = {}): readonly RegraDeValidacao[] {
  return [
    genitorNasceAntesDoFilho(opcoes),
    falecimentoDepoisDoNascimento(opcoes),
    noMaximoDoisGenitoresBiologicos,
    adocaoDepoisDoNascimento(opcoes),
  ];
}
