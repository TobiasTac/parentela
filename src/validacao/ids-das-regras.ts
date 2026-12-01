/** Identificadores das regras P0, disponíveis sem construir as regras de data. */
export const IDS_DAS_REGRAS_PADRAO = Object.freeze([
  "genitor_nasce_antes_do_filho",
  "falecimento_depois_do_nascimento",
  "no_maximo_dois_genitores_biologicos",
  "adocao_depois_do_nascimento",
] as const);

export const [
  ID_GENITOR_NASCE_ANTES_DO_FILHO,
  ID_FALECIMENTO_DEPOIS_DO_NASCIMENTO,
  ID_NO_MAXIMO_DOIS_GENITORES_BIOLOGICOS,
  ID_ADOCAO_DEPOIS_DO_NASCIMENTO,
] = IDS_DAS_REGRAS_PADRAO;
