import { ErroParentela } from "../erros/index.js";
import type {
  ArvoreSoLeitura,
  IdPessoa,
  Ligacao,
  NomesDeParentesco,
  OpcoesDeConsulta,
  Parentesco,
  Pessoa,
  Relacao,
} from "../modelo/index.js";
import { ptBR } from "./nomes.js";

type ArvoreDeSangue = Pick<ArvoreSoLeitura, "pessoa" | "genitores">;

interface Alcance {
  readonly distancia: number;
  readonly caminho: readonly IdPessoa[];
  readonly primeiros: Set<IdPessoa>;
  readonly ramos: Set<IdPessoa>;
}

interface Encontro {
  readonly ancestral: IdPessoa;
  readonly de: Alcance;
  readonly para: Alcance;
  readonly grau: number;
}

function exigirPessoa(arvore: ArvoreDeSangue, id: IdPessoa): Pessoa {
  const pessoa = arvore.pessoa(id);
  if (pessoa === undefined) {
    throw new ErroParentela("PESSOA_NAO_ENCONTRADA", `Pessoa não encontrada: ${id}`);
  }
  return pessoa;
}

function alcances(
  arvore: ArvoreDeSangue,
  origem: IdPessoa,
  opcoes?: OpcoesDeConsulta,
): Map<IdPessoa, Alcance> {
  const resultado = new Map<IdPessoa, Alcance>([
    [origem, { distancia: 0, caminho: [origem], primeiros: new Set(), ramos: new Set() }],
  ]);
  let atuais = [origem];

  while (atuais.length > 0) {
    const seguintes: IdPessoa[] = [];
    for (const atual of atuais) {
      const alcance = resultado.get(atual);
      if (alcance === undefined) continue;
      for (const genitor of arvore.genitores(atual, opcoes)) {
        const distancia = alcance.distancia + 1;
        const existente = resultado.get(genitor.id);
        const primeiros = atual === origem ? [genitor.id] : [...alcance.primeiros];
        if (existente === undefined) {
          resultado.set(genitor.id, {
            distancia,
            caminho: [...alcance.caminho, genitor.id],
            primeiros: new Set(primeiros),
            ramos: new Set([atual]),
          });
          seguintes.push(genitor.id);
        } else if (existente.distancia === distancia) {
          for (const primeiro of primeiros) existente.primeiros.add(primeiro);
          existente.ramos.add(atual);
        }
      }
    }
    atuais = seguintes;
  }
  return resultado;
}

function encontros(
  arvore: ArvoreDeSangue,
  de: IdPessoa,
  para: IdPessoa,
  opcoes?: OpcoesDeConsulta,
): readonly Encontro[] {
  exigirPessoa(arvore, de);
  exigirPessoa(arvore, para);
  const deAte = alcances(arvore, de, opcoes);
  const paraAte = alcances(arvore, para, opcoes);
  const resultado: Encontro[] = [];
  let menorGrau = Number.POSITIVE_INFINITY;

  for (const [ancestral, subida] of deAte) {
    const descida = paraAte.get(ancestral);
    if (descida === undefined) continue;
    const grau = subida.distancia + descida.distancia;
    if (grau < menorGrau) {
      resultado.length = 0;
      menorGrau = grau;
    }
    if (grau === menorGrau) resultado.push({ ancestral, de: subida, para: descida, grau });
  }
  return resultado;
}

function ligacao(
  arvore: ArvoreDeSangue,
  encontro: Encontro,
  opcoes?: OpcoesDeConsulta,
): Ligacao | undefined {
  if (encontro.de.distancia === 0 || encontro.para.distancia === 0) return undefined;
  const ramoDe = encontro.de.ramos.size === 1 ? [...encontro.de.ramos][0] : undefined;
  const ramoPara = encontro.para.ramos.size === 1 ? [...encontro.para.ramos][0] : undefined;
  if (ramoDe === undefined || ramoPara === undefined || ramoDe === ramoPara) return undefined;
  const genitoresDe = new Set(arvore.genitores(ramoDe, opcoes).map((pessoa) => pessoa.id));
  const genitoresPara = new Set(arvore.genitores(ramoPara, opcoes).map((pessoa) => pessoa.id));
  if (genitoresDe.size !== 2 || genitoresPara.size !== 2) return undefined;
  const comuns = [...genitoresDe].filter((id) => genitoresPara.has(id)).length;
  if (comuns === 2) return "bilateral";
  if (comuns === 1) return "unilateral";
  return undefined;
}

/**
 * O grau de parentesco de sangue pelo número de gerações até o ancestral comum.
 *
 * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se qualquer id não existir
 */
export function grau(
  arvore: ArvoreDeSangue,
  de: IdPessoa,
  para: IdPessoa,
  opcoes?: OpcoesDeConsulta,
): number | undefined {
  return encontros(arvore, de, para, opcoes)[0]?.grau;
}

/**
 * Calcula o parentesco de sangue mais próximo; `para` é o parente de `de` (ADR 0008).
 * Com três ou mais genitores em um dos ramos comparados, a ligação fica ausente:
 * “unilateral” e “bilateral” pressupõem exatamente dois genitores em cada ramo.
 *
 * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se qualquer id não existir
 */
export function parentesco(
  arvore: ArvoreDeSangue,
  de: IdPessoa,
  para: IdPessoa,
  opcoes?: OpcoesDeConsulta,
  nomes: NomesDeParentesco = ptBR,
): Parentesco | undefined {
  const candidatos = encontros(arvore, de, para, opcoes);
  const escolhido = candidatos[0];
  if (escolhido === undefined) return undefined;
  if (de === para) {
    const relacao: Relacao = { tipo: "mesma_pessoa" };
    return { nome: nomes(relacao), relacao, grau: 0, parenteNaLei: false, caminho: [de] };
  }

  const subida = escolhido.de.distancia;
  const descida = escolhido.para.distancia;
  const primeiros = new Set(candidatos.flatMap((item) => [...item.de.primeiros]));
  const primeiro = primeiros.size === 1 ? [...primeiros][0] : undefined;
  const sexoDoPrimeiro = primeiro === undefined ? undefined : arvore.pessoa(primeiro)?.sexo;
  const lado =
    sexoDoPrimeiro === "masculino"
      ? "paterno"
      : sexoDoPrimeiro === "feminino"
        ? "materno"
        : undefined;
  const ligacoes = candidatos.map((item) => ligacao(arvore, item, opcoes));
  const ligacaoComum =
    ligacoes.length > 0 && ligacoes.every((item) => item === ligacoes[0]) ? ligacoes[0] : undefined;
  const pessoaPara = exigirPessoa(arvore, para);
  const relacao: Relacao = {
    tipo: "sangue",
    subida,
    descida,
    ...(pessoaPara.sexo === undefined ? {} : { sexo: pessoaPara.sexo }),
    ...(lado === undefined ? {} : { lado }),
    ...(subida === 0 || descida === 0 || ligacaoComum === undefined
      ? {}
      : { ligacao: ligacaoComum }),
  };
  const caminho = [...escolhido.de.caminho, ...escolhido.para.caminho.slice(0, -1).reverse()];
  return {
    nome: nomes(relacao),
    relacao,
    grau: escolhido.grau,
    parenteNaLei: subida === 0 || descida === 0 || escolhido.grau <= 4,
    caminho,
  };
}
