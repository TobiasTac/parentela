import type { ArvoreSoLeitura } from "./arvore.js";
import type { Filiacao, Pessoa, Uniao } from "./dados.js";

/**
 * Um grupo de genitores com os filhos que eles têm em comum (ADR 0006). É o mesmo agrupamento do
 * FAM do GEDCOM:
 *
 * - os filhos são agrupados pelo conjunto exato de genitores, contando todo tipo de filiação;
 * - se os genitores são o casal de uma união, a família leva a união. Um casal com duas uniões
 *   põe os filhos na primeira, e a segunda vira uma família só com o casal;
 * - uma união sem filhos é uma família só com o casal;
 * - filhos de genitores sem união formam uma família sem `uniao`, inclusive com um genitor só;
 * - com três genitores, a família tem os três, e quem exporta decide o que fazer.
 */
export interface Familia {
  /** Na ordem dos cônjuges da união; sem união, na ordem das filiações do primeiro filho. */
  readonly genitores: readonly Pessoa[];
  /** A união do casal, se os genitores forem os cônjuges de uma. */
  readonly uniao?: Uniao;
  /** Na ordem de inserção das pessoas. Lista vazia numa união sem filhos. */
  readonly filhos: readonly Pessoa[];
  /**
   * As filiações dos filhos com estes genitores, filho a filho. É onde está o tipo de cada
   * vínculo, por exemplo para desenhar uma adoção de outro jeito.
   */
  readonly filiacoes: readonly Filiacao[];
}

/**
 * O que um formato de exportação escreve (ADR 0006, Template Method). A lib percorre a árvore e
 * chama os ganchos nesta ordem: `inicio`, cada pessoa na ordem de inserção, cada família (as com
 * união na ordem das uniões, depois as sem união na ordem do primeiro filho) e `fim`.
 *
 * Cada gancho devolve um texto; a lib junta os textos com quebra de linha e pula os vazios.
 *
 * Esta é uma interface que o app implementa: ela só cresce com membros opcionais.
 */
export interface GanchosDeExportacao {
  /** O cabeçalho do arquivo. Opcional. */
  inicio?(arvore: ArvoreSoLeitura): string;
  /** O que escrever para uma pessoa. `""` não escreve nada. */
  pessoa(pessoa: Pessoa, arvore: ArvoreSoLeitura): string;
  /** O que escrever para uma família. `""` não escreve nada. */
  familia(familia: Familia, arvore: ArvoreSoLeitura): string;
  /** O rodapé do arquivo. Opcional. */
  fim?(arvore: ArvoreSoLeitura): string;
}
