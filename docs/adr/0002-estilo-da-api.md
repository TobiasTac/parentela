# 0002. Estilo da API: um objeto com estado, criado por `criarArvore`

Data: 2026-11-29 · Status: aceita

## Contexto

Este ADR decide como o app conversa com a lib. Quem usa a Parentela segue sempre o mesmo fluxo:
carrega os dados, monta a árvore, consulta, valida, exporta e, às vezes, faz uma ou duas escritas
antes de gravar. É assim no backend (uma árvore por requisição), no CLI (um
arquivo inteiro de uma vez) e no exemplo do rebanho (outra configuração). Nenhum deles tem tela
reativa nem botão de desfazer.

## Decisão

### Como o app usa a lib

```ts
import { criarArvore, ptBR } from "parentela";

const resultado = criarArvore(dados, { nomes: ptBR }); // configura uma vez
if (!resultado.ok) {
  mostrar(resultado.problemas); // todos os problemas do JSON, de uma vez (ADR 0005)
  return;
}
const arvore = resultado.valor;

arvore.adicionarPessoa({ id: nina, nome: "Nina" }); // muda esta árvore
arvore.parentesco(lucas, rosa)?.nome; // "bisavó" (ADR 0008)
salvar(arvore.paraDados()); // quem grava é o app
```

### As regras

- **Um objeto com estado.** `criarArvore` devolve uma `Arvore`, que guarda os dados, os índices e a
  configuração. As escritas mudam essa árvore no lugar, sem copiar nada.
- **Configuração na criação.** Nomes, linhagem, regras e tolerância de datas entram em
  `criarArvore(dados, opcoes)` e valem para todas as operações. Só a linhagem pode mudar numa
  consulta (ADR 0006).
- **`criarArvore` é a porta principal.** Ela monta a árvore inteira de uma vez e constrói os índices
  uma vez só. As escritas uma a uma servem para mudanças pequenas.
- **Escrita atômica.** Cada escrita valida tudo antes de mudar qualquer coisa. Se falhar, lança um
  erro e a árvore fica como estava (ADR 0005).
- **Registros imutáveis.** O que a lib devolve não muda depois: uma atualização guarda um
  registro novo no lugar do antigo. O app nunca vê um objeto mudar sozinho.
- **Função e interface públicas, classe interna.** O pacote exporta `criarArvore` (Factory) e o tipo
  `Arvore` (Facade). Se a implementação usar uma classe, ela não é exportada: ninguém estende a
  árvore por herança, e a extensão passa só pelos pontos do ADR 0006.
- **Síncrona e sem entrada e saída.** A lib não lê nem grava arquivo, banco ou rede: ela só
  converte. `criarArvore` recebe o JSON do ADR 0004, e `paraDados()` devolve o mesmo formato.
  Adapters de armazenamento, se vierem, ficam num subcaminho separado, nunca no núcleo (ADR 0001,
  P2).

## Consequências

- O app configura a lib uma vez e não repete opções a cada chamada.
- O núcleo é testado sem banco nem arquivo e roda em Node, no navegador e no React Native.
- A implementação pode mudar sem quebrar quem usa, porque só a função e a interface são públicas.
- Cada escrita precisa de um teste que prove que, quando ela falha, a árvore continua igual.
- Desfazer e tela reativa não vêm prontos, porque a referência da árvore não muda a cada escrita.
  Se um dia forem necessários, entram com uma versão da árvore e eventos (ADR 0001, P2).
- Todos os métodos da árvore entram no bundle de quem usa, mesmo os que não são chamados. Por isso
  as partes grandes e opcionais ficam em subcaminhos, como `parentela/mermaid` e `parentela/gedcom`.
- Cada app escreve as poucas linhas que gravam e carregam o JSON, e cuida da edição simultânea.
