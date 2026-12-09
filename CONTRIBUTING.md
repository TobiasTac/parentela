# Como contribuir

## Ambiente

Requer Node 22.13 ou mais novo.

```bash
git clone https://github.com/TobiasTac/parentela.git
cd parentela
npm install
npm run check
npm run test:watch
npm run coverage
```

O `check` roda lint, dependências entre módulos, formatação, tipos, testes e build.
O `npm install` também faz o build, pelo script `prepare`.
No Windows, use `npm.cmd` se o PowerShell bloquear `npm.ps1`.
Para um clone com as mesmas quebras de linha do CI, use `git -c core.autocrlf=false clone`
seguido da URL acima. Isso evita que o Prettier recuse arquivos convertidos para CRLF.

Para testar o pacote como um consumidor, rode `npm pack` no clone. Ele cria
`parentela-<versão>.tgz`, que outro projeto instala pelo caminho do arquivo:

```bash
npm install /caminho/para/parentela/parentela-<versão>.tgz
```

O `npm run pacote` confere o pacote com publint e attw, como no CI.

## Módulos

| Módulo em `src/` | Responsabilidade e dependências permitidas                      |
| ---------------- | --------------------------------------------------------------- |
| `erros/`         | Códigos e resultados; independente dos demais módulos.          |
| `datas/`         | Datas incertas e comparações; usa `erros`.                      |
| `modelo/`        | Contratos e formato; usa `datas` e `erros`.                     |
| `grafo/`         | Registros, índices e escritas; usa `modelo`, `datas` e `erros`. |
| `parentesco/`    | Relações, nomes e linhagens; usa `grafo`, `modelo` e `erros`.   |
| `validacao/`     | Motor e regras; usa `modelo`, `datas` e `erros`.                |
| `arvore/`        | Fachada e criação; compõe os módulos anteriores.                |
| `exportacao/`    | Esqueleto dos formatos; usa `modelo` e `erros`.                 |
| `mermaid/`       | Diagrama; pode usar `exportacao`, `modelo`, `datas` e `erros`.  |
| `index.ts`       | Reexporta a API principal; Mermaid sai por subcaminho.          |

A direção das dependências está no [ADR 0007](docs/adr/0007-pastas-dependencias-e-divisao.md),
e o `npm run deps` a confere.

## Fluxo de PR

Contribua com uma branch por card, um PR revisado pelo outro integrante e o CI verde.
Mudanças nos contratos dos ADRs 0002 a 0008 precisam de um ADR novo em [docs/adr/](docs/adr).

## Publicação

A publicação no npm sai pelo workflow `publish.yml`, com Trusted Publishing e staged publishing.
Atualize a versão no `package.json` por PR e, depois do merge, envie a tag `v<versão>` na `main`.
O workflow deixa a versão em espera no npm. Ela só sai depois que um mantenedor aprovar com 2FA:

```bash
npm stage list parentela
npm stage approve <stage-id>
```

## Documentação do projeto

- [docs/guia.md](docs/guia.md): guia de uso.
- [docs/adr/](docs/adr): decisões aceitas.
- [docs/familia.md](docs/familia.md): família de teste e gabarito.
- O relatório em PDF ainda não está no repositório.
