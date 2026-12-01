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
import { ancestrais, descendeDe, descendentes } from "../../src/parentesco/geracoes.js";

type ArvoreGeracional = Pick<
  ArvoreSoLeitura,
  "pessoa" | "genitores" | "filhos" | "ancestrais" | "descendentes" | "descendeDe"
>;

/** Árvore mínima que usa as mesmas assinaturas da API pública para as consultas geracionais. */
export function montarArvoreGeracional(
  dados: DadosDaArvore,
  configuracao?: Pick<OpcoesDaArvore, "linhagem">,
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
  };
  return arvore;
}
