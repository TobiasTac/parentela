// A conferência do JSON que chega em `criarArvore` (ADR 0005). Roda em fases, e cada fase só olha
// o que passou na anterior, para um erro não gerar outros em cascata:
//
//   1. formato     a raiz, as três listas e cada registro;
//   2. ids         pessoa ou união com id repetido;
//   3. referências filiação ou união que aponta para quem não existe, filiação repetida e
//                  cônjuges iguais;
//   4. ciclos      filiações que fazem alguém ser ancestral de si mesmo.
//
// Um problema na raiz ou numa lista para tudo: sem as listas, não há o que referenciar.
import { ehObjetoSimples } from "../datas/index.js";
import type { ProblemaNosDados } from "../erros/index.js";
import { IndiceDeFiliacoes } from "../grafo/index.js";
import { problemasDaFiliacao, problemasDaPessoa, problemasDaUniao } from "../modelo/index.js";
import type { CodigoDeErro } from "../erros/index.js";
import type { Filiacao, IdPessoa, Pessoa, Uniao } from "../modelo/index.js";

const listas = ["pessoas", "filiacoes", "unioes"] as const;

const problema = (code: CodigoDeErro, onde: string, mensagem: string): ProblemaNosDados => ({
  code,
  mensagem,
  onde,
});

/** Um registro que passou numa fase, com o lugar dele nos dados, para os problemas seguintes. */
interface NoLugar<T> {
  readonly registro: T;
  readonly onde: string;
}

/**
 * Confere os dados e devolve todos os problemas, em ordem de fase e, dentro da fase, na ordem dos
 * dados. Lista vazia quer dizer que os dados viram uma árvore. O `onde` da raiz é `""`.
 */
export function conferirDados(dados: unknown): ProblemaNosDados[] {
  // Fase 1: a raiz e as listas
  if (!ehObjetoSimples(dados)) {
    return [
      problema(
        "DADO_INVALIDO",
        "",
        "Os dados precisam ser um objeto com as listas pessoas, filiacoes e unioes.",
      ),
    ];
  }
  const estrutura: ProblemaNosDados[] = [];
  for (const campo of Object.keys(dados)) {
    if (!(listas as readonly string[]).includes(campo)) {
      estrutura.push(
        problema(
          "DADO_INVALIDO",
          campo,
          `Os dados não têm o campo ${campo}; só pessoas, filiacoes e unioes.`,
        ),
      );
    }
  }
  for (const lista of listas) {
    if (!Array.isArray(dados[lista])) {
      estrutura.push(
        problema("DADO_INVALIDO", lista, `Falta a lista ${lista}, ou ela não é uma lista.`),
      );
    }
  }
  if (estrutura.length > 0) return estrutura;

  const pessoas = dados.pessoas as readonly unknown[];
  const filiacoes = dados.filiacoes as readonly unknown[];
  const unioes = dados.unioes as readonly unknown[];
  const problemas: ProblemaNosDados[] = [];

  // Fase 1: cada registro. Guarda os que passaram, com o lugar de cada um.
  const pessoasOk = registrosValidos(
    pessoas,
    "pessoas",
    problemasDaPessoa,
    problemas,
  ) as NoLugar<Pessoa>[];
  const filiacoesOk = registrosValidos(
    filiacoes,
    "filiacoes",
    problemasDaFiliacao,
    problemas,
  ) as NoLugar<Filiacao>[];
  const unioesOk = registrosValidos(
    unioes,
    "unioes",
    problemasDaUniao,
    problemas,
  ) as NoLugar<Uniao>[];

  // Fase 2: ids repetidos. O primeiro fica; os seguintes são o problema.
  problemas.push(...idsRepetidos(pessoasOk, "pessoa"), ...idsRepetidos(unioesOk, "união"));

  // Fase 3: referências. Valem os ids de todas as pessoas com um id válido, mesmo as que têm
  // outro campo errado: uma filiação que aponta para uma pessoa com mês 13 não ganha um
  // PESSOA_NAO_ENCONTRADA a mais, porque o problema já está na pessoa.
  const idsConhecidos = new Set(pessoas.flatMap(idValido));
  const pares = new Set<string>();
  const filiacoesReferenciadas: NoLugar<Filiacao>[] = [];
  for (const item of filiacoesOk) {
    const { genitor, filho } = item.registro;
    const faltam = (["genitor", "filho"] as const).filter(
      (campo) => !idsConhecidos.has(item.registro[campo]),
    );
    for (const campo of faltam) {
      problemas.push(
        problema(
          "PESSOA_NAO_ENCONTRADA",
          `${item.onde}.${campo}`,
          `Não existe pessoa com o id ${item.registro[campo]}.`,
        ),
      );
    }
    const par = JSON.stringify([genitor, filho]);
    if (faltam.length > 0) continue;
    if (pares.has(par)) {
      problemas.push(
        problema(
          "FILIACAO_DUPLICADA",
          item.onde,
          `${genitor} já aparece como genitor de ${filho}.`,
        ),
      );
      continue;
    }
    pares.add(par);
    filiacoesReferenciadas.push(item);
  }
  for (const item of unioesOk) {
    const [a, b] = item.registro.conjuges;
    const faltam = [a, b]
      .map((conjuge, i) => ({ conjuge, i }))
      .filter(({ conjuge }) => !idsConhecidos.has(conjuge));
    for (const { conjuge, i } of faltam) {
      problemas.push(
        problema(
          "PESSOA_NAO_ENCONTRADA",
          `${item.onde}.conjuges[${String(i)}]`,
          `Não existe pessoa com o id ${conjuge}.`,
        ),
      );
    }
    if (faltam.length === 0 && a === b) {
      problemas.push(
        problema(
          "CONJUGES_IGUAIS",
          `${item.onde}.conjuges`,
          `${a} não pode ter uma união consigo mesmo.`,
        ),
      );
    }
  }

  // Fase 4: ciclos. As filiações entram uma a uma, na ordem dos dados; a que fecharia um ciclo é o
  // problema e fica de fora, então cada ciclo aparece uma vez. Olha todos os tipos de filiação.
  const indice = new IndiceDeFiliacoes();
  for (const item of filiacoesReferenciadas) {
    const { genitor, filho } = item.registro;
    const caminho = indice.descendencia(filho, genitor);
    if (caminho === undefined) {
      indice.guardar(item.registro);
      continue;
    }
    problemas.push(
      problema(
        "CICLO",
        item.onde,
        genitor === filho
          ? `${genitor} não pode ser genitor de si mesmo.`
          : `${genitor} não pode ser genitor de ${filho}, porque descende dele: ${caminho.join(" → ")}.`,
      ),
    );
  }

  return problemas;
}

/** Confere o formato de cada registro de uma lista e devolve os que passaram. */
function registrosValidos(
  lista: readonly unknown[],
  nome: string,
  conferir: (valor: unknown, onde: string) => ProblemaNosDados[],
  problemas: ProblemaNosDados[],
): NoLugar<unknown>[] {
  const validos: NoLugar<unknown>[] = [];
  lista.forEach((registro, i) => {
    const onde = `${nome}[${String(i)}]`;
    const encontrados = conferir(registro, onde);
    problemas.push(...encontrados);
    if (encontrados.length === 0) validos.push({ registro, onde });
  });
  return validos;
}

function idsRepetidos(
  registros: readonly NoLugar<{ readonly id: string }>[],
  nome: string,
): ProblemaNosDados[] {
  const vistos = new Map<string, string>();
  const problemas: ProblemaNosDados[] = [];
  for (const { registro, onde } of registros) {
    const primeiro = vistos.get(registro.id);
    if (primeiro === undefined) {
      vistos.set(registro.id, onde);
    } else {
      problemas.push(
        problema(
          "ID_DUPLICADO",
          `${onde}.id`,
          `Já existe uma ${nome} com o id ${registro.id}, em ${primeiro}.`,
        ),
      );
    }
  }
  return problemas;
}

/** O id da pessoa, se ele for um texto não vazio, mesmo que outro campo esteja errado. */
function idValido(pessoa: unknown): IdPessoa[] {
  if (!ehObjetoSimples(pessoa)) return [];
  const { id } = pessoa;
  return typeof id === "string" && id !== "" ? [id as IdPessoa] : [];
}
