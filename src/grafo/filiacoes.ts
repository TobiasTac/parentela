import type { Filiacao, IdPessoa } from "../modelo/index.js";

/** A chave de um par: `JSON.stringify` não confunde `["a-b", "c"]` com `["a", "b-c"]`. */
const chave = (genitor: IdPessoa, filho: IdPessoa): string => JSON.stringify([genitor, filho]);

/**
 * As filiações e os índices por genitor e por filho (ADR 0004). Tudo na ordem de inserção:
 * substituir uma filiação mantém a posição dela, então `filhos(joao)` sai sempre na mesma ordem.
 *
 * Não confere nada: o grafo confere antes de chamar. Os três mapas mudam juntos, sempre.
 */
export class IndiceDeFiliacoes {
  readonly #todas = new Map<string, Filiacao>();
  /** Genitor → (filho → filiação). */
  readonly #porGenitor = new Map<IdPessoa, Map<IdPessoa, Filiacao>>();
  /** Filho → (genitor → filiação). */
  readonly #porFilho = new Map<IdPessoa, Map<IdPessoa, Filiacao>>();

  /** A filiação desse par, ou `undefined`. */
  obter(genitor: IdPessoa, filho: IdPessoa): Filiacao | undefined {
    return this.#todas.get(chave(genitor, filho));
  }

  /** Acrescenta um par novo, ou troca o registro de um par que já existe, na mesma posição. */
  guardar(filiacao: Filiacao): void {
    const { genitor, filho } = filiacao;
    this.#todas.set(chave(genitor, filho), filiacao);
    adicionarNoIndice(this.#porGenitor, genitor, filho, filiacao);
    adicionarNoIndice(this.#porFilho, filho, genitor, filiacao);
  }

  remover(genitor: IdPessoa, filho: IdPessoa): void {
    this.#todas.delete(chave(genitor, filho));
    removerDoIndice(this.#porGenitor, genitor, filho);
    removerDoIndice(this.#porFilho, filho, genitor);
  }

  /** Todas as filiações, na ordem de inserção. */
  todas(): readonly Filiacao[] {
    return [...this.#todas.values()];
  }

  /** As filiações em que a pessoa é genitor: uma por filho. */
  comoGenitor(id: IdPessoa): readonly Filiacao[] {
    return [...(this.#porGenitor.get(id)?.values() ?? [])];
  }

  /** As filiações em que a pessoa é filho: uma por genitor. */
  comoFilho(id: IdPessoa): readonly Filiacao[] {
    return [...(this.#porFilho.get(id)?.values() ?? [])];
  }

  /** Quantas filiações a pessoa tem, como genitor e como filho. */
  quantasDe(id: IdPessoa): number {
    return (this.#porGenitor.get(id)?.size ?? 0) + (this.#porFilho.get(id)?.size ?? 0);
  }

  /**
   * A linha de descendência de `ancestral` até `descendente`, pelas filiações de qualquer tipo, ou
   * `undefined` se `descendente` não descende de `ancestral`. A mesma pessoa dá `[ancestral]`.
   *
   * Busca em largura: devolve um dos caminhos mais curtos, sempre o mesmo para os mesmos dados.
   */
  descendencia(ancestral: IdPessoa, descendente: IdPessoa): readonly IdPessoa[] | undefined {
    /** De quem cada pessoa visitada é filha no caminho; o `ancestral` não tem anterior. */
    const anterior = new Map<IdPessoa, IdPessoa | undefined>([[ancestral, undefined]]);
    const fila: IdPessoa[] = [ancestral];

    // O for...of de uma lista enxerga o que entra nela durante o laço: é a fila da busca.
    for (const atual of fila) {
      if (atual === descendente) {
        const caminho: IdPessoa[] = [];
        for (let passo: IdPessoa | undefined = atual; passo !== undefined;) {
          caminho.unshift(passo);
          passo = anterior.get(passo);
        }
        return caminho;
      }
      for (const filho of this.#porGenitor.get(atual)?.keys() ?? []) {
        if (!anterior.has(filho)) {
          anterior.set(filho, atual);
          fila.push(filho);
        }
      }
    }
    return undefined;
  }
}

function adicionarNoIndice(
  indice: Map<IdPessoa, Map<IdPessoa, Filiacao>>,
  de: IdPessoa,
  para: IdPessoa,
  filiacao: Filiacao,
): void {
  let doPar = indice.get(de);
  if (doPar === undefined) {
    doPar = new Map();
    indice.set(de, doPar);
  }
  doPar.set(para, filiacao);
}

function removerDoIndice(
  indice: Map<IdPessoa, Map<IdPessoa, Filiacao>>,
  de: IdPessoa,
  para: IdPessoa,
): void {
  const doPar = indice.get(de);
  doPar?.delete(para);
  // Sem entradas vazias: o índice só tem quem tem filiação.
  if (doPar?.size === 0) indice.delete(de);
}
