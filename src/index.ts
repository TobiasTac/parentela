// Ponto de entrada público da Parentela. Só reexporta: nada é declarado aqui (ADR 0007).

export { criarArvore } from "./arvore/index.js";
export { ano, antesDe, depoisDe, entre, porVoltaDe, vemAntesDe } from "./datas/index.js";
export type { DataIncerta, OpcoesDeComparacao, RespostaIncerta } from "./datas/index.js";
export { ErroParentela } from "./erros/index.js";
export { criarExportador } from "./exportacao/index.js";
export type { CodigoDeErro, DetalhesDoErro, ProblemaNosDados, Resultado } from "./erros/index.js";
export { idPessoa, idUniao } from "./modelo/index.js";
export { soBiologicas, todasAsFiliacoes } from "./parentesco/linhagens.js";
export { ptBR } from "./parentesco/nomes.js";
export type {
  Achado,
  Arvore,
  ArvoreSoLeitura,
  DadosDaArvore,
  Familia,
  Filiacao,
  GanchosDeExportacao,
  IdPessoa,
  IdUniao,
  Json,
  Lado,
  Ligacao,
  Linhagem,
  NomesDeParentesco,
  OpcoesDaArvore,
  OpcoesDeConsulta,
  Parentesco,
  Pessoa,
  PessoaNaGeracao,
  ProblemaDeValidacao,
  RegraDeValidacao,
  Relacao,
  Severidade,
  Sexo,
  SituacaoDaUniao,
  TipoFiliacao,
  TipoUniao,
  Uniao,
} from "./modelo/index.js";
