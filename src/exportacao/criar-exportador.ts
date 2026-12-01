// O esqueleto de exportação (ADR 0006, Template Method por composição). A parte igual para todo
// formato fica aqui: percorrer a árvore, agrupar filiações e uniões em famílias e chamar os ganchos
// numa ordem fixa. Só importa `modelo` e `erros` (ADR 0007).
import { exigirPessoa } from "../erros/index.js";
import type {
  ArvoreSoLeitura,
  Familia,
  Filiacao,
  GanchosDeExportacao,
  IdPessoa,
  Pessoa,
  Uniao,
} from "../modelo/index.js";

/** Os filhos de um mesmo conjunto de genitores, enquanto as famílias são montadas. */
interface Grupo {
  readonly genitores: readonly IdPessoa[];
  readonly filhos: Pessoa[];
  readonly filiacoes: Filiacao[];
}

/** A chave de um conjunto de genitores: a mesma para qualquer ordem. */
function chave(genitores: readonly IdPessoa[]): string {
  return JSON.stringify([...genitores].sort());
}

/**
 * As famílias da árvore, na ordem da exportação. Usa todas as filiações guardadas, sem linhagem:
 * exportar é guardar os dados, e não calcular parentesco.
 */
function familias(arvore: ArvoreSoLeitura): readonly Familia[] {
  const pessoas = arvore.pessoas();
  const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]));
  // Uma árvore coerente sempre tem a pessoa; só uma `ArvoreSoLeitura` mal feita chega ao erro
  const pessoa = (id: IdPessoa): Pessoa => exigirPessoa(porId.get(id), id);

  const filiacoesDoFilho = new Map<IdPessoa, Filiacao[]>();
  for (const filiacao of arvore.filiacoes()) {
    const lista = filiacoesDoFilho.get(filiacao.filho);
    if (lista === undefined) filiacoesDoFilho.set(filiacao.filho, [filiacao]);
    else lista.push(filiacao);
  }

  // Os grupos nascem na ordem do primeiro filho, porque os filhos são lidos na ordem das pessoas
  const grupos = new Map<string, Grupo>();
  for (const filho of pessoas) {
    const doFilho = filiacoesDoFilho.get(filho.id);
    if (doFilho === undefined) continue;
    const genitores = doFilho.map((filiacao) => filiacao.genitor);
    const grupo = grupos.get(chave(genitores)) ?? { genitores, filhos: [], filiacoes: [] };
    grupos.set(chave(genitores), grupo);
    grupo.filhos.push(filho);
    grupo.filiacoes.push(...doFilho);
  }

  const resultado: Familia[] = [];
  const familia = (
    genitores: readonly IdPessoa[],
    grupo: Grupo | undefined,
    uniao?: Uniao,
  ): Familia =>
    Object.freeze({
      genitores: Object.freeze(genitores.map(pessoa)),
      ...(uniao === undefined ? {} : { uniao }),
      filhos: Object.freeze([...(grupo?.filhos ?? [])]),
      filiacoes: Object.freeze([...(grupo?.filiacoes ?? [])]),
    });

  // Primeiro as uniões, na ordem delas. A primeira união de um casal leva os filhos
  for (const uniao of arvore.unioes()) {
    const doCasal = chave(uniao.conjuges);
    resultado.push(familia(uniao.conjuges, grupos.get(doCasal), uniao));
    grupos.delete(doCasal);
  }
  // Depois os filhos de genitores sem união, na ordem do primeiro filho
  for (const grupo of grupos.values()) resultado.push(familia(grupo.genitores, grupo));

  return resultado;
}

/**
 * Cria um exportador a partir dos ganchos de um formato (ADR 0006). O Mermaid e o GEDCOM da lib
 * são feitos do mesmo jeito que um app faria um CSV.
 *
 * O exportador recebe a visão de leitura e não muda a árvore. Ele chama `inicio`, cada pessoa,
 * cada família e `fim`, e junta os textos com quebra de linha, sem linhas vazias para os `""`. O
 * texto não termina em quebra de linha. Um gancho que lança deixa o erro passar como veio.
 *
 * @example
 * ```ts
 * const paraCsv = criarExportador({
 *   inicio: () => "id;nome",
 *   pessoa: (pessoa) => `${pessoa.id};${pessoa.nome ?? ""}`,
 *   familia: () => "",
 * });
 * const csv = paraCsv(arvore);
 * ```
 *
 * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se uma filiação ou união da árvore citar uma
 * pessoa que `pessoas()` não traz. Com a árvore da lib isso não acontece; só com uma
 * `ArvoreSoLeitura` escrita pelo app.
 */
export function criarExportador(ganchos: GanchosDeExportacao): (arvore: ArvoreSoLeitura) => string {
  return (arvore) => {
    const textos = [
      ganchos.inicio?.(arvore),
      ...arvore.pessoas().map((pessoa) => ganchos.pessoa(pessoa, arvore)),
      ...familias(arvore).map((familia) => ganchos.familia(familia, arvore)),
      ganchos.fim?.(arvore),
    ];
    return textos.filter((texto) => texto !== undefined && texto !== "").join("\n");
  };
}
