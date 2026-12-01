import type { NomesDeParentesco, Relacao, Sexo } from "../modelo/index.js";

function termo(masculino: string, feminino: string, sexo?: Sexo): string {
  if (sexo === "masculino") return masculino;
  if (sexo === "feminino") return feminino;
  return `${masculino} ou ${feminino}`;
}

function nomeDeSangue(relacao: Extract<Relacao, { tipo: "sangue" }>): string {
  const { subida, descida, sexo, ligacao, lado } = relacao;
  if (descida === 0) {
    const nomes = [
      ["pai", "mãe"],
      ["avô", "avó"],
      ["bisavô", "bisavó"],
      ["trisavô", "trisavó"],
      ["tetravô", "tetravó"],
    ] as const;
    const par = nomes[subida - 1];
    return par === undefined
      ? `ascendente de ${String(subida)}ª geração`
      : termo(par[0], par[1], sexo);
  }
  if (subida === 0) {
    const nomes = [
      ["filho", "filha"],
      ["neto", "neta"],
      ["bisneto", "bisneta"],
      ["trisneto", "trisneta"],
      ["tetraneto", "tetraneta"],
    ] as const;
    const par = nomes[descida - 1];
    return par === undefined
      ? `descendente de ${String(descida)}ª geração`
      : termo(par[0], par[1], sexo);
  }
  if (subida === 1 && descida === 1) {
    const nome =
      ligacao === "unilateral"
        ? termo("meio-irmão", "meia-irmã", sexo)
        : termo("irmão", "irmã", sexo);
    if (ligacao !== "unilateral" || lado === undefined) return nome;
    return `${nome} por parte de ${lado === "paterno" ? "pai" : "mãe"}`;
  }
  if (descida === 1 && subida === 2) return termo("tio", "tia", sexo);
  if (subida === 1 && descida === 2) return termo("sobrinho", "sobrinha", sexo);
  if (descida === 1 && subida === 3) return termo("tio-avô", "tia-avó", sexo);
  if (subida === 1 && descida === 3) return termo("sobrinho-neto", "sobrinha-neta", sexo);
  if (subida === descida) {
    const primo = termo("primo", "prima", sexo);
    if (subida === 2) return primo;
    if (subida === 3) return `${primo} de segundo grau`;
    return `${primo} de ${String(subida - 1)}º grau`;
  }
  return `parente colateral de ${String(subida + descida)}º grau`;
}

/** Nomes em português para o parentesco calculado. Os demais tipos ganham nomes próprios nos cards posteriores. */
export const ptBR: NomesDeParentesco = (relacao) => {
  if (relacao.tipo === "mesma_pessoa") return "a própria pessoa";
  if (relacao.tipo === "sangue") return nomeDeSangue(relacao);
  if (relacao.tipo === "conjuge") return "cônjuge";
  return "parente por afinidade";
};
