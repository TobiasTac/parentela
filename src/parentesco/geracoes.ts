import { ErroParentela } from "../erros/index.js";
import type {
  ArvoreSoLeitura,
  IdPessoa,
  OpcoesDeConsulta,
  Pessoa,
  PessoaNaGeracao,
} from "../modelo/index.js";

type ArvoreParaGeracoes = Pick<ArvoreSoLeitura, "pessoa" | "genitores" | "filhos">;

function exigirPessoa(arvore: ArvoreParaGeracoes, id: IdPessoa): Pessoa {
  const pessoa = arvore.pessoa(id);
  if (pessoa === undefined) {
    throw new ErroParentela("PESSOA_NAO_ENCONTRADA", `Pessoa não encontrada: ${id}`);
  }
  return pessoa;
}

function percorrerGeracoes(
  arvore: ArvoreParaGeracoes,
  id: IdPessoa,
  proximos: (id: IdPessoa, opcoes?: OpcoesDeConsulta) => readonly Pessoa[],
  opcoes?: OpcoesDeConsulta,
): readonly PessoaNaGeracao[] {
  exigirPessoa(arvore, id);

  const visitados = new Set<IdPessoa>([id]);
  const resultado: PessoaNaGeracao[] = [];
  let geracao = 0;
  let atuais = [id];

  while (atuais.length > 0) {
    const seguintes: IdPessoa[] = [];
    geracao += 1;
    for (const atual of atuais) {
      for (const pessoa of proximos(atual, opcoes)) {
        if (visitados.has(pessoa.id)) continue;
        visitados.add(pessoa.id);
        seguintes.push(pessoa.id);
        resultado.push({ pessoa, geracao });
      }
    }
    atuais = seguintes;
  }

  return resultado;
}

/**
 * Ancestrais por geração, com cada pessoa uma vez na geração mais próxima (ADR 0003).
 * A árvore aplica sua linhagem padrão quando `opcoes.linhagem` não é informada.
 *
 * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`
 */
export function ancestrais(
  arvore: ArvoreParaGeracoes,
  id: IdPessoa,
  opcoes?: OpcoesDeConsulta,
): readonly PessoaNaGeracao[] {
  return percorrerGeracoes(
    arvore,
    id,
    (atual, escolha) => arvore.genitores(atual, escolha),
    opcoes,
  );
}

/**
 * Descendentes por geração, com cada pessoa uma vez na geração mais próxima (ADR 0003).
 * A árvore aplica sua linhagem padrão quando `opcoes.linhagem` não é informada.
 *
 * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`
 */
export function descendentes(
  arvore: ArvoreParaGeracoes,
  id: IdPessoa,
  opcoes?: OpcoesDeConsulta,
): readonly PessoaNaGeracao[] {
  return percorrerGeracoes(arvore, id, (atual, escolha) => arvore.filhos(atual, escolha), opcoes);
}

/**
 * Informa se `pessoa` descende de `ancestral`, respeitando a linhagem da consulta.
 * Uma pessoa não descende de si mesma.
 *
 * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se qualquer id não existir
 */
export function descendeDe(
  arvore: ArvoreParaGeracoes,
  pessoa: IdPessoa,
  ancestral: IdPessoa,
  opcoes?: OpcoesDeConsulta,
): boolean {
  exigirPessoa(arvore, pessoa);
  exigirPessoa(arvore, ancestral);
  if (pessoa === ancestral) return false;
  return ancestrais(arvore, pessoa, opcoes).some(
    ({ pessoa: encontrada }) => encontrada.id === ancestral,
  );
}
