/**
 * O que o app pode ler de um erro, além do `code`, por código (ADR 0005). Só os códigos que têm o
 * que mostrar aparecem aqui; um código ganha detalhes numa versão minor.
 *
 * Os ids são `string`, e não `IdPessoa`, porque `erros` não importa nenhum outro módulo
 * (ADR 0007). Todo `IdPessoa` é um `string`, então o app lê sem conversão.
 */
export interface DetalhesDoErro {
  /** A descendência que já existe, do filho até o genitor: `["maria", "lucas"]`. */
  readonly CICLO: { readonly caminho: readonly string[] };
}
