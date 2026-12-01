// Validação de formato dos registros (ADRs 0004 e 0005). Recebe `unknown`, porque o dado pode
// vir do JSON de `criarArvore` ou de um app em JavaScript, e devolve todos os problemas, cada um
// com o lugar onde está. As escritas lançam o primeiro; `criarArvore` devolve todos.
import { ehObjetoSimples, problemasDaData } from "../datas/index.js";
import type { ProblemaNosDados } from "../erros/index.js";
import type { Filiacao, Pessoa, Sexo, TipoFiliacao, TipoUniao, Uniao } from "./dados.js";

const problema = (onde: string, mensagem: string): ProblemaNosDados => ({
  code: "DADO_INVALIDO",
  mensagem,
  onde,
});

const sexos: readonly Sexo[] = ["feminino", "masculino", "outro"];
const camposDaPessoa: readonly (keyof Pessoa)[] = [
  "id",
  "nome",
  "sexo",
  "nascimento",
  "falecimento",
  "extras",
];

/**
 * Confere se o valor sobrevive à ida e volta em JSON (o tipo `Json`): texto, número finito,
 * booleano, `null`, lista ou objeto simples. Recusa `undefined`, funções, `Date`, `Map`, `NaN` e
 * referências circulares.
 */
function problemasDoJson(
  valor: unknown,
  onde: string,
  abertos = new Set<object>(),
): ProblemaNosDados[] {
  if (valor === null || typeof valor === "string" || typeof valor === "boolean") return [];
  if (typeof valor === "number") {
    return Number.isFinite(valor) ? [] : [problema(onde, `${String(valor)} não existe em JSON.`)];
  }
  if (typeof valor !== "object") return [problema(onde, `Um ${typeof valor} não existe em JSON.`)];
  if (abertos.has(valor)) return [problema(onde, "Referência circular não existe em JSON.")];

  let itens: [string, unknown][];
  if (Array.isArray(valor)) {
    itens = (valor as readonly unknown[]).map((item, i) => [`[${String(i)}]`, item]);
  } else if (ehObjetoSimples(valor)) {
    itens = Object.entries(valor).map(([chave, item]) => [`.${chave}`, item]);
  } else {
    return [problema(onde, "Só objetos simples e listas existem em JSON.")];
  }

  abertos.add(valor);
  const problemas = itens.flatMap(([caminho, item]) =>
    problemasDoJson(item, `${onde}${caminho}`, abertos),
  );
  abertos.delete(valor);
  return problemas;
}

/**
 * Confere um evento com data opcional, como o falecimento e o fim da união (ADR 0004): `{}` diz
 * que aconteceu sem data conhecida, e `{ data }` traz a data.
 */
function problemasDoEvento(valor: unknown, onde: string, nome: string): ProblemaNosDados[] {
  if (!ehObjetoSimples(valor)) {
    return [problema(onde, `${nome} precisa ser um objeto, como {} ou { data }.`)];
  }
  const problemas: ProblemaNosDados[] = [];
  for (const [campo, item] of Object.entries(valor)) {
    if (campo !== "data" && item !== undefined) {
      problemas.push(problema(`${onde}.${campo}`, `${nome} não tem o campo ${campo}.`));
    }
  }
  if (valor.data !== undefined) problemas.push(...problemasDaData(valor.data, `${onde}.data`));
  return problemas;
}

/**
 * Confere se o valor é uma `Pessoa` válida (ADR 0004). Lista vazia quer dizer que ela é válida.
 *
 * Só o `id` é obrigatório, e não pode ser vazio. Um campo com `undefined` conta como ausente; um
 * campo que a pessoa não tem é recusado, porque os dados do app vão em `extras`.
 */
export function problemasDaPessoa(valor: unknown, onde: string): ProblemaNosDados[] {
  if (!ehObjetoSimples(valor)) return [problema(onde, "A pessoa precisa ser um objeto.")];

  const problemas: ProblemaNosDados[] = [];
  for (const [campo, item] of Object.entries(valor)) {
    if (item !== undefined && !(camposDaPessoa as readonly string[]).includes(campo)) {
      problemas.push(
        problema(
          `${onde}.${campo}`,
          `A pessoa não tem o campo ${campo}; use extras para dados do app.`,
        ),
      );
    }
  }

  const { id, nome, sexo, nascimento, falecimento, extras } = valor;

  if (typeof id !== "string" || id === "") {
    problemas.push(problema(`${onde}.id`, "O id precisa ser um texto não vazio."));
  }
  if (nome !== undefined && typeof nome !== "string") {
    problemas.push(problema(`${onde}.nome`, "O nome precisa ser um texto."));
  }
  if (sexo !== undefined && !(sexos as readonly unknown[]).includes(sexo)) {
    problemas.push(
      problema(`${onde}.sexo`, `Sexo desconhecido: use "feminino", "masculino" ou "outro".`),
    );
  }
  if (nascimento !== undefined) {
    problemas.push(...problemasDaData(nascimento, `${onde}.nascimento`));
  }
  if (falecimento !== undefined) {
    problemas.push(...problemasDoEvento(falecimento, `${onde}.falecimento`, "O falecimento"));
  }
  if (extras !== undefined) {
    if (ehObjetoSimples(extras)) {
      problemas.push(...problemasDoJson(extras, `${onde}.extras`));
    } else {
      problemas.push(problema(`${onde}.extras`, "extras precisa ser um objeto."));
    }
  }

  return problemas;
}

const tiposDeFiliacao: readonly TipoFiliacao[] = ["biologica", "adotiva", "socioafetiva"];
const camposDaFiliacao: readonly (keyof Filiacao)[] = ["genitor", "filho", "tipo", "desde"];

/**
 * Confere se o valor é uma `Filiacao` válida (ADR 0004). Lista vazia quer dizer que ela é válida.
 *
 * `genitor` e `filho` são ids não vazios, e `tipo` é obrigatório. `desde` é opcional. Como na
 * pessoa, `undefined` conta como ausente e campo desconhecido é recusado.
 */
export function problemasDaFiliacao(valor: unknown, onde: string): ProblemaNosDados[] {
  if (!ehObjetoSimples(valor)) return [problema(onde, "A filiação precisa ser um objeto.")];

  const problemas: ProblemaNosDados[] = [];
  for (const [campo, item] of Object.entries(valor)) {
    if (item !== undefined && !(camposDaFiliacao as readonly string[]).includes(campo)) {
      problemas.push(problema(`${onde}.${campo}`, `A filiação não tem o campo ${campo}.`));
    }
  }

  const { genitor, filho, tipo, desde } = valor;
  for (const [campo, id] of [
    ["genitor", genitor],
    ["filho", filho],
  ] as const) {
    if (typeof id !== "string" || id === "") {
      problemas.push(problema(`${onde}.${campo}`, `O ${campo} precisa ser um id não vazio.`));
    }
  }
  if (!(tiposDeFiliacao as readonly unknown[]).includes(tipo)) {
    problemas.push(
      problema(
        `${onde}.tipo`,
        `Tipo de filiação desconhecido: ${tipo === undefined ? "ausente" : JSON.stringify(tipo)}. ` +
          `Use "biologica", "adotiva" ou "socioafetiva".`,
      ),
    );
  }
  if (desde !== undefined) problemas.push(...problemasDaData(desde, `${onde}.desde`));

  return problemas;
}

const tiposDeUniao: readonly TipoUniao[] = ["casamento", "uniao_estavel"];
const camposDaUniao: readonly (keyof Uniao)[] = ["id", "conjuges", "tipo", "inicio", "fim"];

/**
 * Confere se o valor é uma `Uniao` válida (ADR 0004). Lista vazia quer dizer que ela é válida.
 *
 * `id` não vazio, `conjuges` como um par de ids não vazios e `tipo` são obrigatórios; `inicio` e
 * `fim` são opcionais. Cônjuges iguais não são problema de formato: a escrita os recusa com
 * `CONJUGES_IGUAIS`, depois de conferir que a pessoa existe.
 */
export function problemasDaUniao(valor: unknown, onde: string): ProblemaNosDados[] {
  if (!ehObjetoSimples(valor)) return [problema(onde, "A união precisa ser um objeto.")];

  const problemas: ProblemaNosDados[] = [];
  for (const [campo, item] of Object.entries(valor)) {
    if (item !== undefined && !(camposDaUniao as readonly string[]).includes(campo)) {
      problemas.push(problema(`${onde}.${campo}`, `A união não tem o campo ${campo}.`));
    }
  }

  const { id, conjuges, tipo, inicio, fim } = valor;
  if (typeof id !== "string" || id === "") {
    problemas.push(problema(`${onde}.id`, "O id precisa ser um texto não vazio."));
  }
  if (!Array.isArray(conjuges) || conjuges.length !== 2) {
    problemas.push(problema(`${onde}.conjuges`, "conjuges precisa ser um par: [a, b]."));
  } else {
    (conjuges as readonly unknown[]).forEach((conjuge, i) => {
      if (typeof conjuge !== "string" || conjuge === "") {
        problemas.push(
          problema(`${onde}.conjuges[${String(i)}]`, "Cada cônjuge precisa ser um id não vazio."),
        );
      }
    });
  }
  if (!(tiposDeUniao as readonly unknown[]).includes(tipo)) {
    problemas.push(
      problema(
        `${onde}.tipo`,
        `Tipo de união desconhecido: ${tipo === undefined ? "ausente" : JSON.stringify(tipo)}. ` +
          `Use "casamento" ou "uniao_estavel".`,
      ),
    );
  }
  if (inicio !== undefined) problemas.push(...problemasDaData(inicio, `${onde}.inicio`));
  if (fim !== undefined) problemas.push(...problemasDoEvento(fim, `${onde}.fim`, "O fim"));

  return problemas;
}
