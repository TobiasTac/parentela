// O gabarito de parentesco do ADR 0008, como dados para `it.each`. Cada linha diz o que `para` é
// de `de`. O `sexo` da relação é sempre o de `para`.
import type { IdPessoa, Parentesco } from "../../src/index.js";
import { p } from "./familia.js";

export interface LinhaDoGabarito {
  /** O número da linha na tabela do ADR 0008, para o teste que falhar dizer qual é. */
  readonly linha: number;
  readonly de: IdPessoa;
  readonly para: IdPessoa;
  /**
   * O parentesco esperado, ou `undefined` quando não há. Sem o `caminho`: o ADR só o dá na linha
   * 4 (ver {@link caminhoDaLinha4}). Comparem com `toMatchObject`.
   */
  readonly esperado: Omit<Parentesco, "caminho"> | undefined;
  /** Cônjuge e afinidade são P1 (ADR 0001): os testes do P0 pulam estas linhas até o card 35. */
  readonly p1?: true;
}

export const gabarito: readonly LinhaDoGabarito[] = [
  // Linha reta
  {
    linha: 1,
    de: p.lucas,
    para: p.maria,
    esperado: {
      nome: "mãe",
      relacao: { tipo: "sangue", subida: 1, descida: 0, sexo: "feminino", lado: "materno" },
      grau: 1,
      parenteNaLei: true,
    },
  },
  {
    linha: 2,
    de: p.lucas,
    para: p.francisca,
    esperado: {
      nome: "avó",
      relacao: { tipo: "sangue", subida: 2, descida: 0, sexo: "feminino", lado: "materno" },
      grau: 2,
      parenteNaLei: true,
    },
  },
  {
    linha: 3,
    de: p.lucas,
    para: p.rosa,
    esperado: {
      nome: "bisavó",
      relacao: { tipo: "sangue", subida: 3, descida: 0, sexo: "feminino", lado: "materno" },
      grau: 3,
      parenteNaLei: true,
    },
  },
  {
    linha: 4,
    de: p.lucas,
    para: p.benedita,
    esperado: {
      nome: "bisavó",
      relacao: { tipo: "sangue", subida: 3, descida: 0, sexo: "feminino", lado: "materno" },
      grau: 3,
      parenteNaLei: true,
    },
  },

  // Colaterais
  {
    linha: 5,
    de: p.maria,
    para: p.joao,
    esperado: {
      nome: "tio",
      relacao: {
        tipo: "sangue",
        subida: 2,
        descida: 1,
        sexo: "masculino",
        lado: "materno",
        ligacao: "bilateral",
      },
      grau: 3,
      parenteNaLei: true,
    },
  },
  {
    linha: 6,
    de: p.joao,
    para: p.maria,
    // Sem lado: os dois genitores de João são os ancestrais comuns
    esperado: {
      nome: "sobrinha",
      relacao: { tipo: "sangue", subida: 1, descida: 2, sexo: "feminino", ligacao: "bilateral" },
      grau: 3,
      parenteNaLei: true,
    },
  },
  {
    linha: 7,
    de: p.lucas,
    para: p.joao,
    esperado: {
      nome: "tio-avô",
      relacao: {
        tipo: "sangue",
        subida: 3,
        descida: 1,
        sexo: "masculino",
        lado: "materno",
        ligacao: "bilateral",
      },
      grau: 4,
      parenteNaLei: true,
    },
  },
  {
    linha: 8,
    de: p.maria,
    para: p.ana,
    esperado: {
      nome: "prima",
      relacao: {
        tipo: "sangue",
        subida: 2,
        descida: 2,
        sexo: "feminino",
        lado: "materno",
        ligacao: "bilateral",
      },
      grau: 4,
      parenteNaLei: true,
    },
  },
  {
    linha: 9,
    de: p.lucas,
    para: p.beatriz,
    // 6º grau colateral: a lib calcula, mas a lei só vai até o 4º (D7)
    esperado: {
      nome: "prima de segundo grau",
      relacao: {
        tipo: "sangue",
        subida: 3,
        descida: 3,
        sexo: "feminino",
        lado: "materno",
        ligacao: "bilateral",
      },
      grau: 6,
      parenteNaLei: false,
    },
  },

  // Irmãos e meio-irmãos (D4 e D5)
  {
    linha: 10,
    de: p.ana,
    para: p.davi,
    esperado: {
      nome: "meio-irmão por parte de pai",
      relacao: {
        tipo: "sangue",
        subida: 1,
        descida: 1,
        sexo: "masculino",
        lado: "paterno",
        ligacao: "unilateral",
      },
      grau: 2,
      parenteNaLei: true,
    },
  },
  {
    linha: 11,
    de: p.ana,
    para: p.semnome,
    // Sem sexo: o semnome não tem; sem lado: os dois genitores são comuns
    esperado: {
      nome: "irmão ou irmã",
      relacao: { tipo: "sangue", subida: 1, descida: 1, ligacao: "bilateral" },
      grau: 2,
      parenteNaLei: true,
    },
  },
  {
    linha: 12,
    de: p.davi,
    para: p.semnome,
    esperado: {
      nome: "meio-irmão ou meia-irmã por parte de pai",
      relacao: { tipo: "sangue", subida: 1, descida: 1, lado: "paterno", ligacao: "unilateral" },
      grau: 2,
      parenteNaLei: true,
    },
  },

  // Adoção conta como filiação plena (D1)
  {
    linha: 13,
    de: p.maria,
    para: p.tiago,
    esperado: {
      nome: "irmão",
      relacao: { tipo: "sangue", subida: 1, descida: 1, sexo: "masculino", ligacao: "bilateral" },
      grau: 2,
      parenteNaLei: true,
    },
  },
  {
    linha: 14,
    de: p.tiago,
    para: p.rosa,
    esperado: {
      nome: "avó",
      relacao: { tipo: "sangue", subida: 2, descida: 0, sexo: "feminino", lado: "materno" },
      grau: 2,
      parenteNaLei: true,
    },
  },
  {
    linha: 15,
    de: p.lucas,
    para: p.tiago,
    esperado: {
      nome: "tio",
      relacao: {
        tipo: "sangue",
        subida: 2,
        descida: 1,
        sexo: "masculino",
        lado: "materno",
        ligacao: "bilateral",
      },
      grau: 3,
      parenteNaLei: true,
    },
  },

  // Cônjuges (D2): P1. Cônjuge não é parente, então não tem grau
  {
    linha: 16,
    de: p.joao,
    para: p.marta,
    p1: true,
    esperado: {
      nome: "ex-esposa",
      relacao: { tipo: "conjuge", sexo: "feminino", uniao: "casamento", situacao: "encerrada" },
      parenteNaLei: false,
    },
  },
  {
    linha: 17,
    de: p.rosa,
    para: p.jose,
    p1: true,
    esperado: {
      nome: "marido",
      relacao: { tipo: "conjuge", sexo: "masculino", uniao: "casamento", situacao: "viuvez" },
      parenteNaLei: false,
    },
  },

  // Afinidade (D6): P1
  {
    linha: 18,
    de: p.ana,
    para: p.helena,
    p1: true,
    esperado: {
      nome: "madrasta",
      relacao: {
        tipo: "afinidade",
        forma: "conjuge_do_parente",
        subida: 1,
        descida: 0,
        sexo: "feminino",
        situacao: "vigente",
      },
      grau: 1,
      parenteNaLei: true,
    },
  },
  {
    linha: 19,
    de: p.carlos,
    para: p.francisca,
    p1: true,
    esperado: {
      nome: "sogra",
      relacao: {
        tipo: "afinidade",
        forma: "parente_do_conjuge",
        subida: 1,
        descida: 0,
        sexo: "feminino",
        situacao: "vigente",
      },
      grau: 1,
      parenteNaLei: true,
    },
  },

  // Sem parentesco: Rafael é companheiro da prima de Maria, e isso não gera afinidade
  { linha: 20, de: p.maria, para: p.rafael, esperado: undefined },
];

/** O único caminho que o ADR 0008 dá: Benedita é bisavó de Lucas pelo lado do avô Pedro. */
export const caminhoDaLinha4: readonly IdPessoa[] = [p.lucas, p.maria, p.pedro, p.benedita];
