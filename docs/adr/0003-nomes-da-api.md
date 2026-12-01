# 0003. Nomes da API: português sem acentos e convenções fixas

Data: 2026-11-29 · Status: aceita

## Contexto

Nomes são a parte da API que o app mais lê e a mais cara de mudar: cada renomeação quebra quem usa.
Este ADR fixa o idioma e as regras que decidem cada nome novo. Ele vale para tudo o que é contrato:
funções, métodos, tipos, campos do JSON, valores literais, códigos de erro e ids de regras. Os
textos que a lib produz para pessoas, como "bisavó", não entram aqui: eles vêm dos nomes de
parentesco que o app configura (ADR 0006).

## Decisão

### Idioma

- **Português sem acentos e sem ç** em todos os contratos: `criarArvore`, `IdPessoa`, `genitor`,
  `conjuges`. O vocabulário é o mesmo do direito brasileiro, sem tradução no meio.
- **Nada de mistura.** Nenhum nome é metade português, metade inglês. As exceções são nomes que a
  plataforma fixa:
  - os ganchos `toJSON`, `Symbol.iterator` e `toString`;
  - os campos que `ErroParentela` herda de `Error`: `message`, `name` e `cause`;
  - o campo `code`, que segue a convenção dos erros do Node (`err.code`) e o que as ferramentas
    esperam de um erro. Ele vale em todo lugar que traz um código de erro, inclusive no
    `ProblemaNosDados`, ao lado de `mensagem` e `onde`.
- **O lint garante.** A regra `id-match` do ESLint, com o padrão `^[A-Za-z0-9_$]*$` e
  `properties: true`, recusa identificador com acento.

### Consultas

- **Substantivos, sempre como métodos:** `arvore.filhos(maria)`, `arvore.pessoas()`. Singular para
  um item (`pessoa`), plural para lista (`filhos`) e o nome do conceito para um valor calculado
  (`parentesco`).
- **Predicados:** `tem` mais substantivo para existência (`temPessoa`); verbo no presente para a
  relação entre duas pessoas (`descendeDe`), em vez de `ehX`.

**As consultas.** As de registros leem o que está guardado; as de grafo andam pelos vínculos, e as
que seguem filiações aceitam `{ linhagem }` opcional (ADR 0006).

| Grupo     | Consultas                                                                                                                                                      |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registros | `pessoa(id)`, `uniao(id)`, `temPessoa(id)`, `pessoas()`, `filiacoes()`, `unioes()`                                                                             |
| Grafo     | `genitores(id)`, `filhos(id)`, `conjuges(id)`, `ancestrais(id)`, `descendentes(id)`, `descendeDe(pessoa, ancestral)`, `grau(de, para)`, `parentesco(de, para)` |

- **`filiacoes()` e `unioes()`** existem porque as regras de validação precisam ler o tipo e as
  datas de cada vínculo (`adocao_depois_do_nascimento`, `no_maximo_dois_genitores_biologicos`), e
  `genitores` só devolve pessoas.
- **`conjuges(id)`** responde "com quem a pessoa já teve união": os cônjuges de todas as uniões,
  inclusive as encerradas e as de viuvez. Cada pessoa aparece uma vez, na ordem da primeira união
  com ela, porque a lista traz pessoas e não uniões, e "Marta, Marta" não diria a que união cada
  uma se refere. A história completa, com datas, quantas vezes e se a união continua, fica em
  `unioes()` e `uniao(id)`; calcular a viuvez é do parentesco.
- **`descendeDe(pessoa, ancestral)`:** `descendeDe(lucas, rosa)` é verdadeiro, porque Lucas descende
  de Rosa. Antes de ligar um genitor a um filho, `descendeDe(genitor, filho)` diz se a filiação
  formaria um ciclo (ADR 0005).
- **Ancestrais e descendentes por geração.** `ancestrais` e `descendentes` devolvem
  `readonly PessoaNaGeracao[]`, itens `{ pessoa, geracao }` em ordem de geração. A `geracao` começa
  em 1 (pais = 1, avós = 2), o mesmo número do grau na linha reta (Código Civil, art. 1.594), então
  `ancestrais` e `parentesco` falam a mesma língua. Cada pessoa aparece uma vez só, na geração mais
  próxima: é o que resolve quem está em duas gerações, como num casamento entre primos ou no
  rebanho. Não há limite de gerações; se for preciso, um `ate?: number` nas opções entra depois sem
  quebrar ninguém.
- **Sem `irmaos(id)`.** O `parentesco` já responde irmão e meio-irmão, com o lado (linhas 10 a 13
  do gabarito do ADR 0008). Como o app não implementa `Arvore`, acrescentar a consulta depois é
  mudança minor.

**Regra de ausência:**

| Caso                                                    | Resposta                         |
| ------------------------------------------------------- | -------------------------------- |
| Busca por id que não existe (`pessoa(id)`, `uniao(id)`) | `undefined`                      |
| Existência (`temPessoa(id)`)                            | `false`; é a única que não falha |
| Consulta de grafo com id que não existe                 | Erro `PESSOA_NAO_ENCONTRADA`     |
| Predicado entre duas pessoas com id que não existe      | Erro `PESSOA_NAO_ENCONTRADA`     |
| A pessoa existe e não tem nada (sem filhos)             | Lista vazia                      |

Lista vazia nunca significa "id errado": o erro mostra o bug onde ele nasceu.

### Escritas

- **Trio fixo:** `adicionar`, `atualizar` e `remover` para cada registro, nove métodos:

  | Registro | Escritas                                                                                                        |
  | -------- | --------------------------------------------------------------------------------------------------------------- |
  | Pessoa   | `adicionarPessoa(pessoa)`, `atualizarPessoa(id, mudancas)`, `removerPessoa(id)`                                 |
  | Filiação | `adicionarFiliacao(filiacao)`, `atualizarFiliacao(genitor, filho, mudancas)`, `removerFiliacao(genitor, filho)` |
  | União    | `adicionarUniao(uniao)`, `atualizarUniao(id, mudancas)`, `removerUniao(id)`                                     |

- **A filiação é identificada pelo par genitor e filho** (ADR 0004). Nela, só `tipo` e `desde`
  mudam; outro genitor ou outro filho é outra filiação.
- **Atualizações recebem só o que muda.** Um campo ausente fica como está; um campo com `undefined`
  explícito é apagado: `atualizarUniao(id, { fim: undefined })` tira o fim de uma união encerrada
  por engano. O id nunca muda, porque as filiações e as uniões apontam para ele.
- **Não há verbos de domínio:** encerrar uma união é `atualizarUniao(id, { fim })`.
- **`criar`** só para funções que devolvem um objeto novo (`criarArvore`, `criarExportador`).

### Forma

- `camelCase` para funções, métodos, campos e variáveis; `PascalCase` para tipos, sem prefixo `I`
  nem sufixo `Type` (`Arvore`, e não `IArvore`).
- Siglas como palavra: `Gedcom`, `Json`, `Id` (`IdPessoa`, `exportarGedcom`).
- Valores literais em minúsculas com sublinhado (`"uniao_estavel"`, `"por_volta_de"`).
- Códigos de erro em maiúsculas com sublinhado (`PESSOA_NAO_ENCONTRADA`). Mensagens de erro em
  português; os programas decidem pelo `code`, nunca pelo texto.

### A convenção em uso

```ts
const resultado = criarArvore(dados);
if (!resultado.ok) throw new Error("dados inválidos");
const arvore = resultado.valor;

arvore.pessoa(lucas); // Pessoa | undefined
arvore.temPessoa(lucas); // boolean
arvore.filhos(maria); // lista; erro PESSOA_NAO_ENCONTRADA se maria não existir
arvore.descendeDe(lucas, rosa); // boolean; erro se algum dos dois não existir
arvore.parentesco(lucas, rosa)?.nome; // "bisavó"
arvore.adicionarPessoa({ id: nina, nome: "Nina" });
arvore.atualizarUniao(joaoMarta, { fim: { data: { tipo: "em", ano: 1988 } } });
```

### Glossário

| Conceito                  | Nome na API                  | Em inglês, se um dia trocarem | Observação                                  |
| ------------------------- | ---------------------------- | ----------------------------- | ------------------------------------------- |
| Árvore                    | `Arvore`, `criarArvore`      | tree                          |                                             |
| Árvore só para leitura    | `ArvoreSoLeitura`            | read-only tree                | O que as regras de validação recebem        |
| Problema nos dados        | `ProblemaNosDados`           | input issue                   | Do `criarArvore`; não existe árvore         |
| Problema de validação     | `ProblemaDeValidacao`        | validation issue              | Do `validar()`; a árvore existe             |
| Severidade                | `Severidade`                 | severity                      | `"erro"` ou `"aviso"`                       |
| Sexo                      | `Sexo`                       | sex                           | `"feminino"`, `"masculino"` ou `"outro"`    |
| Pessoa                    | `Pessoa`, `IdPessoa`         | person                        |                                             |
| Filiação                  | `Filiacao`                   | parent-child relationship     |                                             |
| Genitor (pai ou mãe)      | `genitor`                    | parent                        | `parent` é pai ou mãe; parente é `relative` |
| Filho                     | `filho`                      | child                         | Vale para qualquer sexo                     |
| União                     | `Uniao`, `IdUniao`           | union, couple                 |                                             |
| Cônjuge                   | `conjuges`                   | spouse, partner               |                                             |
| União estável             | `"uniao_estavel"`            | sem equivalente exato         | Instituto do direito brasileiro             |
| Parentesco                | `parentesco`                 | kinship                       |                                             |
| Grau                      | `grau`                       | degree                        | Contado pelo Código Civil                   |
| Ancestrais e descendentes | `ancestrais`, `descendentes` | ancestors, descendants        |                                             |
| Pessoa numa geração       | `PessoaNaGeracao`            | person in a generation        | Item de `ancestrais` e `descendentes`       |
| Nomes de parentesco       | `NomesDeParentesco`          | kinship namer                 | A função `(relacao) => string` (ADR 0006)   |
| Linhagem                  | `Linhagem`                   | lineage                       | Escolhe as filiações que contam (ADR 0006)  |
| Data incerta              | `DataIncerta`                | uncertain date                |                                             |
| Resposta incerta          | `RespostaIncerta`            | uncertain answer              | `"sim"`, `"nao"` ou `"talvez"`              |
| Dados do app              | `extras`                     | extras                        |                                             |
| Família                   | `Familia`                    | family                        | Genitores e filhos em comum (ADR 0006)      |
| Ganchos de exportação     | `GanchosDeExportacao`        | export hooks                  | O que um formato implementa (ADR 0006)      |
| Código de erro            | `CodigoDeErro`               | error code                    | Os 11 códigos do ADR 0005                   |

## Consequências

- Cada nome novo sai destas regras e do glossário, sem discussão em PR.
- As consultas leem como frases (`arvore.filhos(maria)`), e id errado aparece como erro.
- O erro de id inexistente não está no nome do método: precisa estar na documentação e num teste
  de cada consulta.
- Quem não lê português não usa a lib sem tradução. Publicar para todo mundo exige renomear antes
  da 1.0 (ADR 0001, P2).
- Alguns nomes sem acento ficam estranhos (`conjuges`, `uniao`).
- A regra `id-match` entra no `eslint.config.js`.
