import type { Achado, IdPessoa, RegraDeValidacao } from "../../modelo/index.js";
import { ID_NO_MAXIMO_DOIS_GENITORES_BIOLOGICOS } from "../ids-das-regras.js";

/** Conta genitores biológicos distintos, preservando sua ordem de cadastro no achado. */
export const noMaximoDoisGenitoresBiologicos: RegraDeValidacao = {
  id: ID_NO_MAXIMO_DOIS_GENITORES_BIOLOGICOS,
  severidadePadrao: "erro",
  verificar(arvore) {
    const porFilho = new Map<IdPessoa, Set<IdPessoa>>();
    for (const filiacao of arvore.filiacoes()) {
      if (filiacao.tipo !== "biologica") continue;
      const genitores = porFilho.get(filiacao.filho) ?? new Set<IdPessoa>();
      genitores.add(filiacao.genitor);
      porFilho.set(filiacao.filho, genitores);
    }
    const achados: Achado[] = [];
    for (const [filho, genitores] of porFilho) {
      if (genitores.size <= 2) continue;
      const nomes = [...genitores].map((id) => arvore.pessoa(id)?.nome ?? id);
      achados.push({
        mensagem: `${arvore.pessoa(filho)?.nome ?? filho} tem mais de dois genitores biológicos: ${nomes.join(", ")}.`,
        pessoas: [filho, ...genitores],
      });
    }
    return achados;
  },
};
