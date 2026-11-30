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
- **Regra de ausência:**
  | Caso                                               | Resposta                         |
  | -------------------------------------------------- | -------------------------------- |
  | Busca por id que não existe (`pessoa(id)`)         | `undefined`                      |
  | Existência (`temPessoa(id)`)                       | `false`; é a única que não falha |
  | Consulta de grafo com id que não existe            | Erro `PESSOA_NAO_ENCONTRADA`     |
  | Predicado entre duas pessoas com id que não existe | Erro `PESSOA_NAO_ENCONTRADA`     |
  | A pessoa existe e não tem nada (sem filhos)        | Lista vazia                      |

Lista vazia nunca significa "id errado": o erro mostra o bug onde ele nasceu.

### Escritas

- **Trio fixo:** `adicionar`, `atualizar` e `remover` seguidos do conceito (`adicionarPessoa`,
  `atualizarUniao`, `removerFiliacao`). Não há verbos de domínio: encerrar uma união é
  `atualizarUniao(id, { fim })`.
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
| Data incerta              | `DataIncerta`                | uncertain date                |                                             |
| Dados do app              | `extras`                     | extras                        |                                             |

## Consequências

- Cada nome novo sai destas regras e do glossário, sem discussão em PR.
- As consultas leem como frases (`arvore.filhos(maria)`), e id errado aparece como erro.
- O erro de id inexistente não está no nome do método: precisa estar na documentação e num teste
  de cada consulta.
- Quem não lê português não usa a lib sem tradução. Publicar para todo mundo exige renomear antes
  da 1.0 (ADR 0001, P2).
- Alguns nomes sem acento ficam estranhos (`conjuges`, `uniao`).
- A regra `id-match` entra no `eslint.config.js`.
