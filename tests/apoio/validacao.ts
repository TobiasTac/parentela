import type { ArvoreSoLeitura, DadosDaArvore } from "../../src/index.js";
import {
  ancestrais,
  descendeDe,
  descendentes,
  grau,
  parentesco,
} from "../../src/parentesco/index.js";
import { montarArvore } from "./arvore.js";
import { familia } from "../fixtures/familia.js";

/**
 * Mini-fachada até o card 9. Todas as consultas usam o mesmo grafo da família carregada.
 * O objeto de leitura expõe só as consultas da interface, com os métodos ligados ao grafo.
 */
export function familiaParaValidacao(dados: DadosDaArvore = familia): {
  readonly arvore: ArvoreSoLeitura;
  readonly retrato: () => unknown;
} {
  const grafo = montarArvore(dados);
  const arvore: ArvoreSoLeitura = {
    pessoa: (id) => grafo.pessoa(id),
    temPessoa: (id) => grafo.temPessoa(id),
    pessoas: () => grafo.pessoas(),
    uniao: (id) => grafo.uniao(id),
    unioes: () => grafo.unioes(),
    filiacoes: () => grafo.filiacoes(),
    genitores: (id, opcoes) => grafo.genitores(id, opcoes),
    filhos: (id, opcoes) => grafo.filhos(id, opcoes),
    conjuges: (id) => grafo.conjuges(id),
    ancestrais: (id, opcoes) => ancestrais(arvore, id, opcoes),
    descendentes: (id, opcoes) => descendentes(arvore, id, opcoes),
    descendeDe: (pessoa, ancestral, opcoes) => descendeDe(arvore, pessoa, ancestral, opcoes),
    grau: (de, para, opcoes) => grau(arvore, de, para, opcoes),
    parentesco: (de, para, opcoes) => parentesco(arvore, de, para, opcoes),
  };
  return {
    arvore,
    retrato: () => ({
      dados: grafo.paraDados(),
      vinculos: grafo.pessoas().map(({ id }) => ({
        id,
        genitores: grafo.genitores(id),
        filhos: grafo.filhos(id),
        conjuges: grafo.conjuges(id),
      })),
    }),
  };
}
