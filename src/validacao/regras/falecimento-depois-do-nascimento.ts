import { vemAntesDe } from "../../datas/index.js";
import type { OpcoesDeComparacao } from "../../datas/index.js";
import type { Achado, RegraDeValidacao } from "../../modelo/index.js";
import { ID_FALECIMENTO_DEPOIS_DO_NASCIMENTO } from "../ids-das-regras.js";

/** Falecer no mesmo dia do nascimento é permitido. Sem data do falecimento, nada é comparado. */
export function falecimentoDepoisDoNascimento(opcoes: OpcoesDeComparacao): RegraDeValidacao {
  return {
    id: ID_FALECIMENTO_DEPOIS_DO_NASCIMENTO,
    severidadePadrao: "erro",
    verificar(arvore) {
      const achados: Achado[] = [];
      for (const pessoa of arvore.pessoas()) {
        if (pessoa.nascimento === undefined || pessoa.falecimento?.data === undefined) continue;
        const resposta = vemAntesDe(pessoa.falecimento.data, pessoa.nascimento, opcoes);
        if (resposta === "nao") continue;
        achados.push({
          mensagem:
            resposta === "talvez"
              ? `É possível, mas não certo, que ${pessoa.nome ?? pessoa.id} tenha falecido antes de nascer.`
              : `${pessoa.nome ?? pessoa.id} faleceu antes de nascer.`,
          pessoas: [pessoa.id],
          ...(resposta === "talvez" ? { incerto: true } : {}),
        });
      }
      return achados;
    },
  };
}
