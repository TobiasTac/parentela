// O diagrama Mermaid da árvore (ADR 0006). É feito só com os ganchos do `criarExportador`, do
// mesmo jeito que um app faria o próprio formato.
import { criarExportador } from "../exportacao/index.js";
import type { ArvoreSoLeitura, Familia, IdPessoa, Pessoa, TipoUniao } from "../modelo/index.js";
import { protegerRotulo, textoDoPeriodo } from "./textos.js";

const recuo = "    ";

const nomeDoTipo: Readonly<Record<TipoUniao, string>> = {
  casamento: "casamento",
  uniao_estavel: "união estável",
};

/**
 * O rótulo de uma pessoa: `José<br/>jose · 1925–1995`. Sem nome, só a linha do id, com o período
 * se houver.
 */
function rotuloDaPessoa(pessoa: Pessoa): string {
  const periodo = textoDoPeriodo(pessoa.nascimento, pessoa.falecimento);
  const id = protegerRotulo(pessoa.id) + (periodo === "" ? "" : ` · ${periodo}`);
  return pessoa.nome === undefined ? id : `${protegerRotulo(pessoa.nome)}<br/>${id}`;
}

/** O rótulo de uma união: `casamento 1978–1988`, `união estável 2005` ou só `casamento`. */
function rotuloDaUniao(familia: Familia): string | undefined {
  if (familia.uniao === undefined) return undefined;
  const periodo = textoDoPeriodo(familia.uniao.inicio, familia.uniao.fim);
  const tipo = nomeDoTipo[familia.uniao.tipo];
  return periodo === "" ? tipo : `${tipo} ${periodo}`;
}

/**
 * O texto de um diagrama Mermaid (`flowchart TD`) da árvore, para o app colar num Markdown, no
 * mermaid.live ou numa tela própria. Desenhar fica com o app (ADR 0001).
 *
 * - Pessoas são caixas, com o nome, o id e as datas. Sem nome, a caixa tem borda tracejada.
 * - Cada família é um nó: a união numa caixa arredondada, com o tipo e o período; sem união, um nó
 *   pequeno sem texto. Os genitores ligam à família, e a família liga aos filhos.
 * - A união encerrada (com `fim`) usa linha pontilhada, e o filho com algum vínculo adotivo ou
 *   socioafetivo na família usa seta pontilhada.
 * - Os nós se chamam `p1`, `p2`… e `f1`, `f2`…, na ordem da exportação. O id do app fica no rótulo.
 *
 * Usa todas as filiações, sem linhagem: uma adoção aparece mesmo com `soBiologicas`.
 *
 * @example
 * ```ts
 * import { exportarMermaid } from "parentela/mermaid";
 *
 * const texto = exportarMermaid(arvore);
 * // flowchart TD
 * //     p1["José<br/>jose · 1925–1995"]
 * //     ...
 * ```
 */
export function exportarMermaid(arvore: ArvoreSoLeitura): string {
  // O estado é de uma exportação só: cada chamada cria o próprio exportador
  const noDaPessoa = new Map<IdPessoa, string>(
    arvore.pessoas().map((pessoa, i) => [pessoa.id, `p${String(i + 1)}`]),
  );
  const no = (id: IdPessoa): string => noDaPessoa.get(id) ?? "";
  const incertos: string[] = [];
  let familias = 0;

  return criarExportador({
    inicio: () => "flowchart TD",

    pessoa(pessoa) {
      if (pessoa.nome === undefined) incertos.push(no(pessoa.id));
      return `${recuo}${no(pessoa.id)}["${rotuloDaPessoa(pessoa)}"]`;
    },

    familia(familia) {
      familias += 1;
      const noDaFamilia = `f${String(familias)}`;
      const rotulo = rotuloDaUniao(familia);
      const linhas = [
        rotulo === undefined
          ? `${recuo}${noDaFamilia}((" "))`
          : `${recuo}${noDaFamilia}(["${protegerRotulo(rotulo)}"])`,
      ];
      const ligacao = familia.uniao?.fim === undefined ? "---" : "-.-";
      for (const genitor of familia.genitores) {
        linhas.push(`${recuo}${no(genitor.id)} ${ligacao} ${noDaFamilia}`);
      }
      for (const filho of familia.filhos) {
        const soBiologica = familia.filiacoes
          .filter((filiacao) => filiacao.filho === filho.id)
          .every((filiacao) => filiacao.tipo === "biologica");
        linhas.push(`${recuo}${noDaFamilia} ${soBiologica ? "-->" : "-.->"} ${no(filho.id)}`);
      }
      return linhas.join("\n");
    },

    fim: () =>
      incertos.length === 0
        ? ""
        : `${recuo}classDef incerto stroke-dasharray: 5 5\n${recuo}class ${incertos.join(",")} incerto`,
  })(arvore);
}
