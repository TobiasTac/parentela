import type { NomesDeParentesco, Relacao, Sexo } from "../modelo/index.js";

function termo(masculino: string, feminino: string, sexo?: Sexo): string {
  if (sexo === "masculino") return masculino;
  if (sexo === "feminino") return feminino;
  return `${masculino} ou ${feminino}`;
}

const ordinais = [
  "primeiro",
  "segundo",
  "terceiro",
  "quarto",
  "quinto",
  "sexto",
  "sétimo",
  "oitavo",
  "nono",
  "décimo",
];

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
      ["trineto", "trineta"],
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
    const grau = subida - 1;
    return `${primo} de ${ordinais[grau - 1] ?? `${String(grau)}º`} grau`;
  }
  return `parente colateral de ${String(subida + descida)}º grau`;
}

/**
 * Dá o nome em português à relação. Um app pode chamar `ptBR(relacao)` dentro da opção
 * `nomes` para usar o vocabulário padrão nos casos que quiser.
 *
 * Primos à mesma distância do ancestral comum recebem o grau dessa distância menos um.
 * A primeira geração de primos usa apenas “primo” ou “prima”. Da segunda à décima, o grau
 * vem por extenso (“prima de terceiro grau”). A partir da décima primeira, usa “11º grau”.
 * Para distâncias diferentes sem termo próprio, soma subida e descida (“parente colateral
 * de 5º grau” para o filho de um primo). Na linha reta, a partir da sexta geração, usa
 * “ascendente de 6ª geração” ou “descendente de 6ª geração”, com o número correspondente.
 */
export const ptBR: NomesDeParentesco = (relacao) => {
  if (relacao.tipo === "mesma_pessoa") return "a própria pessoa";
  if (relacao.tipo === "sangue") return nomeDeSangue(relacao);
  if (relacao.tipo === "conjuge") return "cônjuge";
  return "parente por afinidade";
};
