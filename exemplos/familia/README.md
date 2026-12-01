# Árvore da família

Rode `npm run demo:familia` na raiz com Node 22.13 ou mais recente. O comando instala, compila e executa este consumidor TypeScript do pacote `parentela`.
Os JSONs foram gerados da fixture `tests/fixtures/familia.ts` via `criarArvore(...).valor.paraDados()`. As duas variantes mudam apenas os dados necessários ao roteiro.
A saída mostra parentescos, relatórios, entrada mal formada e uma escrita recusada com `CICLO`. Maria em 1950 gera um erro para Francisca e um aviso para Pedro, também nascido em 1950.
O programa salva `familia.mmd` nesta pasta, para usar no mermaid.live ou no slide, e mostra como o app descreve a pessoa sem nome a partir dos genitores.
