# 0007. Pastas, dependências e pacote

Data: 2026-11-26 · Status: proposta

## Contexto

Este ADR define como o código da Parentela se organiza, em que direção os módulos podem depender
uns dos outros, como o pacote é publicado e onde ficam os programas que usam a lib. A regra de
dependências precisa ser conferida por uma ferramenta, e não pela memória de quem programa.

## Decisão

### Módulos

Cada pasta só importa as da coluna "Pode importar". Os contratos (tipos e interfaces) ficam embaixo
e as implementações em cima, para regras e exportadores dependerem da visão somente leitura sem
importar a fachada.

| Pasta                         | Assunto                                                          | Pode importar                            |
| ----------------------------- | ---------------------------------------------------------------- | ---------------------------------------- |
| `src/erros/`                  | `ErroParentela`, códigos e `Resultado`                           | Nada                                     |
| `src/datas/`                  | `DataIncerta` e comparação com "talvez"                          | `erros`                                  |
| `src/modelo/`                 | Tipos públicos, interfaces de extensão e validação de formato    | `datas`, `erros`                         |
| `src/grafo/`                  | Registros, índices, escritas com invariantes e consultas diretas | `modelo`, `datas`, `erros`               |
| `src/parentesco/`             | Grau, relação, linhagens e os nomes `ptBR`                       | `grafo`, `modelo`, `erros`               |
| `src/validacao/`              | Relatório, regras padrão e pacote do direito brasileiro          | `modelo`, `datas`, `erros`               |
| `src/arvore/`                 | `criarArvore`, a fachada que junta grafo, parentesco e validação | Todas as anteriores                      |
| `src/exportacao/`             | `criarExportador`, o esqueleto de exportação com ganchos         | `modelo`                                 |
| `src/mermaid/`, `src/gedcom/` | Formatos, nos subcaminhos                                        | `exportacao`, `modelo`, `datas`, `erros` |
| `src/index.ts`                | Ponto de entrada público, que só reexporta                       | Tudo, menos os subcaminhos               |

- **Sem ciclos, na direção da tabela.** O `.dependency-cruiser.cjs` traduz a tabela em regras (uma
  contra ciclos e uma por linha), e o script `deps` (`depcruise src --config
.dependency-cruiser.cjs`) entra no `npm run check`. Uma importação na direção errada quebra o
  check.
- **Testes** em `tests/`, uma pasta por assunto, só pela API pública. A família de teste fica em
  `tests/fixtures/familia.ts`, e a descrição dela em `docs/familia.md`.

### Pacote

```json
{
  "exports": {
    ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
    "./mermaid": { "types": "./dist/mermaid/index.d.ts", "default": "./dist/mermaid/index.js" },
    "./gedcom": { "types": "./dist/gedcom/index.d.ts", "default": "./dist/gedcom/index.js" },
    "./package.json": "./package.json"
  }
}
```

- O núcleo fica pequeno, e as partes opcionais entram por subcaminho. O `tsc` já gera uma pasta por
  subcaminho, sem ferramenta nova.
- Nenhuma dependência em tempo de execução, nem no núcleo nem no CLI (o `node:util` já lê
  argumentos). Dependências de desenvolvimento são livres, com o motivo explicado no PR. Uma
  dependência de execução só entra com um ADR.
- O pacote é conferido com `publint` e `attw --profile esm-only`.

### Programas que usam a lib

| Pasta               | O que é                                                      |
| ------------------- | ------------------------------------------------------------ |
| `exemplos/familia/` | Um app de árvore da família                                  |
| `exemplos/rebanho/` | Um pedigree de rebanho, com nomes, linhagem e regra próprios |
| `cli/`              | O `parentela check`                                          |

- Cada um tem `package.json` e tsconfig próprios e instala a lib como pacote (`file:../..`), do
  mesmo jeito que um app de fora. O núcleo continua sem os tipos do Node.
- No CI, um passo faz o build, empacota com `npm pack`, instala o pacote nos consumidores e roda
  todos.
- Instala a lib pelo GitHub ou pelo arquivo do `npm pack`.

## Consequências

- A arquitetura é conferida no CI, e não em revisão.
- Os consumidores provam o reuso do jeito que um app de fora usaria a lib: instalando o pacote.
- Rodar um consumidor exige o build da lib antes e um `npm install` na pasta dele.
- O `.dependency-cruiser.cjs` precisa acompanhar a tabela quando surgir um módulo novo.
- O `dependency-cruiser` não funciona com o TypeScript 7.0; se o projeto passar para ele, precisa
  esperar a 7.1.
- O leitor de GEDCOM, quando vier, é escrito do zero.
