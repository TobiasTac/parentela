import type { ArvoreSoLeitura } from "../../src/index.js";
import { familiaCarregada, retrato } from "./arvore.js";

/** A família carregada por `criarArvore`, com um retrato para conferir que nada mudou. */
export function familiaParaValidacao(): {
  readonly arvore: ArvoreSoLeitura;
  readonly retrato: () => unknown;
} {
  const arvore = familiaCarregada();
  return { arvore, retrato: () => retrato(arvore) };
}
