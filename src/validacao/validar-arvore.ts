import { ErroParentela } from "../erros/index.js";
import type {
  Achado,
  ArvoreSoLeitura,
  OpcoesDaArvore,
  ProblemaDeValidacao,
  RegraDeValidacao,
} from "../modelo/index.js";

// O card 18 acrescenta aqui as regras padrão, criadas com a tolerância da configuração.
const regrasPadrao: readonly RegraDeValidacao[] = [];

function comparar(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Roda as regras sobre a visão de leitura da árvore e monta um relatório novo (ADRs 0005 e 0006).
 * A fachada chama esta função em `validar()`, passando as opções da criação.
 *
 * A configuração já recebe `toleranciaPorVoltaDe` para as regras de data do card 18.
 * Sem regras, o relatório é vazio. Regras desligadas não rodam. Achados incertos saem como aviso.
 * A ordem é por id da regra e depois pelo id da primeira pessoa, considerando lista vazia como
 * texto vazio. Empates preservam a ordem dos achados.
 *
 * @throws {ErroParentela} `REGRA_FALHOU`, com o erro original em `cause`, se uma regra lançar
 */
export function validarArvore(
  arvore: ArvoreSoLeitura,
  configuracao: Pick<OpcoesDaArvore, "regras" | "severidades" | "toleranciaPorVoltaDe">,
): readonly ProblemaDeValidacao[] {
  const problemas: ProblemaDeValidacao[] = [];
  for (const regra of [...regrasPadrao, ...(configuracao.regras ?? [])]) {
    const severidades = configuracao.severidades;
    const severidade =
      severidades !== undefined && Object.hasOwn(severidades, regra.id)
        ? (severidades[regra.id] ?? regra.severidadePadrao)
        : regra.severidadePadrao;
    if (severidade === "desligada") continue;

    let achados: readonly Achado[];
    try {
      achados = regra.verificar(arvore);
    } catch (cause) {
      throw new ErroParentela("REGRA_FALHOU", `A regra ${regra.id} falhou.`, { cause });
    }
    for (const achado of achados) {
      problemas.push({
        regra: regra.id,
        severidade: achado.incerto === true ? "aviso" : severidade,
        mensagem: achado.mensagem,
        pessoas: [...achado.pessoas],
      });
    }
  }
  return problemas.sort(
    (a, b) => comparar(a.regra, b.regra) || comparar(a.pessoas[0] ?? "", b.pessoas[0] ?? ""),
  );
}
