import { ErroParentela } from "./erro-parentela.js";

/** O erro de uma consulta ou escrita com um id de pessoa que não existe (ADR 0003). */
export function pessoaNaoEncontrada(id: string): ErroParentela {
  return new ErroParentela("PESSOA_NAO_ENCONTRADA", `Não existe pessoa com o id ${id}.`);
}

/**
 * Devolve a pessoa encontrada, ou lança `PESSOA_NAO_ENCONTRADA`. É genérica porque `erros` não
 * importa o tipo `Pessoa` (ADR 0007): quem chama passa o resultado da busca.
 *
 * @example
 * ```ts
 * const pessoa = exigirPessoa(arvore.pessoa(id), id);
 * ```
 *
 * @throws {ErroParentela} `PESSOA_NAO_ENCONTRADA`, se a busca deu `undefined`
 */
export function exigirPessoa<T>(pessoa: T | undefined, id: string): T {
  if (pessoa === undefined) throw pessoaNaoEncontrada(id);
  return pessoa;
}
