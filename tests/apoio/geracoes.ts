// Ponte de testes até a fachada do card 9 existir. Só este arquivo importa a implementação interna.
import { todasAsFiliacoes } from "../../src/index.js";
import type {
  ArvoreSoLeitura,
  DadosDaArvore,
  IdPessoa,
  OpcoesDaArvore,
  OpcoesDeConsulta,
  Pessoa,
} from "../../src/index.js";
import {
  ancestrais,
  descendeDe,
  descendentes,
  grau,
  parentesco,
} from "../../src/parentesco/index.js";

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

/** Árvore mínima que usa as mesmas assinaturas da API pública para as consultas geracionais. */
export function montarArvoreGeracional(
  dados: DadosDaArvore,
  configuracao?: Pick<OpcoesDaArvore, "linhagem" | "nomes">,
): ArvoreGeracional {
  const porId = new Map(dados.pessoas.map((pessoa) => [pessoa.id, pessoa]));

  function vizinhos(
    id: IdPessoa,
    direcao: "genitores" | "filhos",
    opcoes?: OpcoesDeConsulta,
  ): Pessoa[] {
    const filiacoes = (opcoes?.linhagem ?? configuracao?.linhagem ?? todasAsFiliacoes)(
      dados.filiacoes,
    );
    return filiacoes
      .filter((filiacao) => (direcao === "genitores" ? filiacao.filho : filiacao.genitor) === id)
      .flatMap((filiacao) => {
        const pessoa = porId.get(direcao === "genitores" ? filiacao.genitor : filiacao.filho);
        return pessoa === undefined ? [] : [pessoa];
      });
  }

  const arvore: ArvoreGeracional = {
    pessoa: (id) => porId.get(id),
    genitores: (id, opcoes) => vizinhos(id, "genitores", opcoes),
    filhos: (id, opcoes) => vizinhos(id, "filhos", opcoes),
    ancestrais: (id, opcoes) => ancestrais(arvore, id, opcoes),
    descendentes: (id, opcoes) => descendentes(arvore, id, opcoes),
    descendeDe: (pessoa, ancestral, opcoes) => descendeDe(arvore, pessoa, ancestral, opcoes),
    grau: (de, para, opcoes) => grau(arvore, de, para, opcoes),
    parentesco: (de, para, opcoes) => parentesco(arvore, de, para, opcoes, configuracao?.nomes),
  };
  return arvore;
}
