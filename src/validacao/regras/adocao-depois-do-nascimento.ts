import { vemAntesDe } from "../../datas/index.js";
import type { OpcoesDeComparacao } from "../../datas/index.js";
import type { Achado, RegraDeValidacao } from "../../modelo/index.js";
import { ID_ADOCAO_DEPOIS_DO_NASCIMENTO } from "../ids-das-regras.js";

/**
 * Compara a adoção com o nascimento do filho. Duas datas conhecidas apenas como “em 1990”
 * podem ter dias diferentes, por isso geram um achado incerto e um aviso no relatório.
 */
export function adocaoDepoisDoNascimento(opcoes: OpcoesDeComparacao): RegraDeValidacao {
  return {
    id: ID_ADOCAO_DEPOIS_DO_NASCIMENTO,
    severidadePadrao: "erro",
    verificar(arvore) {
      const achados: Achado[] = [];
      for (const filiacao of arvore.filiacoes()) {
        if (filiacao.tipo !== "adotiva" || filiacao.desde === undefined) continue;
        const filho = arvore.pessoa(filiacao.filho);
        if (filho?.nascimento === undefined) continue;
        const resposta = vemAntesDe(filiacao.desde, filho.nascimento, opcoes);
        if (resposta === "nao") continue;
        const genitor = arvore.pessoa(filiacao.genitor);
        achados.push({
          mensagem:
            resposta === "talvez"
              ? `É possível, mas não certo, que a adoção de ${filho.nome ?? filho.id} por ${genitor?.nome ?? filiacao.genitor} tenha ocorrido antes do nascimento.`
              : `A adoção de ${filho.nome ?? filho.id} por ${genitor?.nome ?? filiacao.genitor} ocorreu antes do nascimento.`,
          pessoas: [filho.id, filiacao.genitor],
          ...(resposta === "talvez" ? { incerto: true } : {}),
        });
      }
      return achados;
    },
  };
}
