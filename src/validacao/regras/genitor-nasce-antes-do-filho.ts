import { vemAntesDe } from "../../datas/index.js";
import type { OpcoesDeComparacao } from "../../datas/index.js";
import type { Achado, RegraDeValidacao } from "../../modelo/index.js";
import { ID_GENITOR_NASCE_ANTES_DO_FILHO } from "../ids-das-regras.js";

/** Confere o nascimento apenas nas filiações biológicas, independentemente da linhagem. */
export function genitorNasceAntesDoFilho(opcoes: OpcoesDeComparacao): RegraDeValidacao {
  return {
    id: ID_GENITOR_NASCE_ANTES_DO_FILHO,
    severidadePadrao: "erro",
    verificar(arvore) {
      const achados: Achado[] = [];
      for (const filiacao of arvore.filiacoes()) {
        if (filiacao.tipo !== "biologica") continue;
        const genitor = arvore.pessoa(filiacao.genitor);
        const filho = arvore.pessoa(filiacao.filho);
        if (genitor?.nascimento === undefined || filho?.nascimento === undefined) continue;
        const resposta = vemAntesDe(genitor.nascimento, filho.nascimento, opcoes);
        if (resposta === "sim") continue;
        achados.push({
          mensagem:
            resposta === "talvez"
              ? `É possível, mas não certo, que ${genitor.nome ?? genitor.id} não tenha nascido antes de ${filho.nome ?? filho.id}.`
              : `${genitor.nome ?? genitor.id} não nasceu antes de ${filho.nome ?? filho.id}.`,
          pessoas: [filho.id, genitor.id],
          ...(resposta === "talvez" ? { incerto: true } : {}),
        });
      }
      return achados;
    },
  };
}
