/**
 * Copia um dado no formato do ADR 0004 e congela a cópia inteira. Campos com `undefined` somem,
 * porque ausente quer dizer desconhecido. A árvore guarda só cópias: o app pode mudar o objeto que
 * passou sem mexer na árvore, e o registro que a árvore devolve nunca muda (ADR 0002).
 *
 * Só serve para dados já conferidos: listas, objetos simples e valores primitivos.
 */
export function copiaCongelada<T>(valor: T): T {
  if (Array.isArray(valor)) {
    return Object.freeze((valor as readonly unknown[]).map(copiaCongelada)) as T;
  }
  if (typeof valor === "object" && valor !== null) {
    const copia: Record<string, unknown> = {};
    for (const [campo, item] of Object.entries(valor)) {
      if (item !== undefined) copia[campo] = copiaCongelada(item);
    }
    return Object.freeze(copia) as T;
  }
  return valor;
}

/**
 * Copia um dado no formato do ADR 0004 sem congelar nada. É o que `paraDados()` entrega: o app
 * pode mexer na cópia, por exemplo antes de gravar, sem alterar a árvore.
 */
export function copiaSolta<T>(valor: T): T {
  if (Array.isArray(valor)) return (valor as readonly unknown[]).map(copiaSolta) as T;
  if (typeof valor === "object" && valor !== null) {
    const copia: Record<string, unknown> = {};
    for (const [campo, item] of Object.entries(valor)) copia[campo] = copiaSolta(item);
    return copia as T;
  }
  return valor;
}
