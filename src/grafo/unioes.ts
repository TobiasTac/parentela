import type { IdPessoa, IdUniao, Uniao } from "../modelo/index.js";

/**
 * As uniões e o índice por pessoa (ADR 0004). Tudo na ordem de inserção: substituir uma união
 * mantém a posição dela, então `conjuges(joao)` sai sempre na mesma ordem.
 *
 * Não confere nada: o grafo confere antes de chamar. Os dois mapas mudam juntos, sempre. Os
 * cônjuges de uma união nunca mudam, então substituir não mexe em quem está no índice.
 */
export class IndiceDeUnioes {
  readonly #todas = new Map<IdUniao, Uniao>();
  /** Pessoa → (união → união), uma entrada por união de que ela participa. */
  readonly #porPessoa = new Map<IdPessoa, Map<IdUniao, Uniao>>();

  /** A união com esse id, ou `undefined`. */
  obter(id: IdUniao): Uniao | undefined {
    return this.#todas.get(id);
  }

  /** Acrescenta uma união nova, ou troca o registro de uma que já existe, na mesma posição. */
  guardar(uniao: Uniao): void {
    this.#todas.set(uniao.id, uniao);
    for (const conjuge of uniao.conjuges) {
      let daPessoa = this.#porPessoa.get(conjuge);
      if (daPessoa === undefined) {
        daPessoa = new Map();
        this.#porPessoa.set(conjuge, daPessoa);
      }
      daPessoa.set(uniao.id, uniao);
    }
  }

  remover(id: IdUniao): void {
    const uniao = this.#todas.get(id);
    if (uniao === undefined) return;
    this.#todas.delete(id);
    for (const conjuge of uniao.conjuges) {
      const daPessoa = this.#porPessoa.get(conjuge);
      daPessoa?.delete(id);
      // Sem entradas vazias: o índice só tem quem tem união.
      if (daPessoa?.size === 0) this.#porPessoa.delete(conjuge);
    }
  }

  /** Todas as uniões, na ordem de inserção. */
  todas(): readonly Uniao[] {
    return [...this.#todas.values()];
  }

  /** As uniões de que a pessoa participa, na ordem de inserção. */
  daPessoa(id: IdPessoa): readonly Uniao[] {
    return [...(this.#porPessoa.get(id)?.values() ?? [])];
  }

  /** De quantas uniões a pessoa participa. */
  quantasDe(id: IdPessoa): number {
    return this.#porPessoa.get(id)?.size ?? 0;
  }
}
