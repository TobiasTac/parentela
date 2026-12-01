// As consultas de gerações e de parentesco, pela fachada. Era a ponte até o card 9; agora só
// guarda o nome que os testes de parentesco já usam.
import type { ArvoreSoLeitura, DadosDaArvore, OpcoesDaArvore } from "../../src/index.js";
import { montarArvore } from "./arvore.js";

type ArvoreGeracional = Pick<
  ArvoreSoLeitura,
  | "pessoa"
  | "genitores"
  | "filhos"
  | "ancestrais"
  | "descendentes"
  | "descendeDe"
  | "grau"
  | "parentesco"
>;

/** A árvore criada por `criarArvore`, com a linhagem e os nomes das opções. */
export function montarArvoreGeracional(
  dados: DadosDaArvore,
  configuracao?: Pick<OpcoesDaArvore, "linhagem" | "nomes">,
): ArvoreGeracional {
  return montarArvore(dados, configuracao);
}
