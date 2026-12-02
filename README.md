# Parentela

[![CI](https://github.com/TobiasTac/parentela/actions/workflows/ci.yml/badge.svg)](https://github.com/TobiasTac/parentela/actions/workflows/ci.yml)

A Parentela guarda uma árvore genealógica em memória e responde quem é parente de quem, em que grau e por qual caminho, com a contagem do Código Civil.
Aceita adoção, multiparentalidade e datas incertas, e também serve a outros domínios, como pedigree de rebanho.
A lib não grava arquivos, desenha telas nem controla usuários.

## Requisitos

- Node **22.13 ou mais novo**, com CI no Node 22 e 24.
- Pacote ESM com tipos TypeScript e nenhuma dependência em tempo de execução.
- Em CommonJS, o Node também carrega com `const { criarArvore } = require("parentela")`.
- Apenas o Node é testado. O núcleo usa APIs JavaScript disponíveis em outros ambientes.

## Instalação

A Parentela ainda não está publicada no npm. A versão do repositório é `0.0.0`. A tag `v0.1.0` e o arquivo `parentela-0.1.0.tgz` serão disponibilizados na entrega do pacote.
Após a publicação da tag no GitHub:

```bash
npm install github:TobiasTac/parentela#v0.1.0
```

Também será possível baixar `parentela-0.1.0.tgz` em
[Releases](https://github.com/TobiasTac/parentela/releases) e instalar:

```bash
npm install ./parentela-0.1.0.tgz
```

Para usar a versão atual, gere o pacote a partir do repositório:

```bash
git clone https://github.com/TobiasTac/parentela.git
cd parentela
npm install
npm run build
npm pack
```

Em outro projeto, instale o arquivo gerado. Substitua o caminho pelo local do clone:

```bash
npm init -y
npm install /caminho/para/parentela/parentela-0.0.0.tgz
```

## Uso rápido

Salve como `exemplo.mjs` no projeto consumidor e rode `node exemplo.mjs`. Os próximos trechos usam os mesmos `dados`, ids e `arvore` deste exemplo.

```js
import { criarArvore, idPessoa } from "parentela";
import { exportarMermaid } from "parentela/mermaid";
const rosa = idPessoa("rosa"),
  maria = idPessoa("maria"),
  lucas = idPessoa("lucas");
const dados = {
  pessoas: [
    { id: rosa, nome: "Rosa", sexo: "feminino", nascimento: { tipo: "em", ano: 1930 } },
    { id: maria, nome: "Maria", sexo: "feminino", nascimento: { tipo: "em", ano: 1975 } },
    { id: lucas, nome: "Lucas", nascimento: { tipo: "em", ano: 2003 } },
  ],
  filiacoes: [
    { genitor: rosa, filho: maria, tipo: "biologica" },
    { genitor: maria, filho: lucas, tipo: "biologica" },
  ],
  unioes: [],
};
const resultado = criarArvore(dados);
if (!resultado.ok) throw new Error(JSON.stringify(resultado.problemas));
const arvore = resultado.valor;
// Direção: “para é o quê de de”. Rosa é avó de Lucas.
console.log(arvore.parentesco(lucas, rosa));
console.log(arvore.validar()); // []
console.log(exportarMermaid(arvore)); // texto do diagrama
```

A consulta devolve o nome e os dados para o app decidir como apresentá-los:

```js
// { nome: "avó",
//   relacao: { tipo: "sangue", subida: 2, descida: 0, sexo: "feminino", lado: "materno" },
//   grau: 2, parenteNaLei: true, caminho: ["lucas", "maria", "rosa"] }
```

## Conceitos

| Conceito     | Representação                                                               |
| ------------ | --------------------------------------------------------------------------- |
| Pessoa       | Só `id` é obrigatório. Nome, sexo, nascimento e falecimento são opcionais.  |
| Filiação     | Par `genitor` e `filho`, com tipo `biologica`, `adotiva` ou `socioafetiva`. |
| União        | Dois cônjuges, tipo `casamento` ou `uniao_estavel`, início e fim opcionais. |
| Data incerta | `em`, `por_volta_de`, `entre`, `antes_de` ou `depois_de`.                   |
| `extras`     | Dados JSON do app, como raça e brinco, preservados na ida e volta.          |

Detalhes em [docs/adr/0004-modelo-de-dados.md](https://github.com/TobiasTac/parentela/blob/main/docs/adr/0004-modelo-de-dados.md).

## Pontos de extensão

Passe as opções no segundo argumento de `criarArvore`.

### Nomes

Troque um termo e delegue os demais ao `ptBR`:

```js
import { ptBR } from "parentela";
const opcoesNomes = {
  nomes: (relacao) => (ptBR(relacao) === "avó" ? "vovó" : ptBR(relacao)),
};
const comNomes = criarArvore(dados, opcoesNomes);
console.log(comNomes.ok && comNomes.valor.parentesco(lucas, rosa)?.nome); // vovó
```

### Linhagem

A opção da chamada prevalece sobre a configuração da árvore:

```js
import { soBiologicas, todasAsFiliacoes } from "parentela";
const biologica = criarArvore(dados, { linhagem: soBiologicas });
if (biologica.ok) {
  console.log(biologica.valor.genitores(lucas));
  console.log(biologica.valor.parentesco(lucas, rosa, { linhagem: todasAsFiliacoes }));
}
```

### Regras do app

A regra recebe apenas consultas e devolve achados com mensagem e pessoas:

```js
const todaPessoaTemNome = {
  id: "toda_pessoa_tem_nome",
  severidadePadrao: "erro",
  verificar: (leitura) =>
    leitura
      .pessoas()
      .filter((pessoa) => pessoa.nome === undefined)
      .map((pessoa) => ({ mensagem: "Pessoa sem nome", pessoas: [pessoa.id] })),
};
const dadosComPessoaSemNome = {
  ...dados,
  pessoas: [...dados.pessoas, { id: idPessoa("semnome") }],
};
const comRegra = criarArvore(dadosComPessoaSemNome, { regras: [todaPessoaTemNome] });
if (!comRegra.ok) throw new Error(JSON.stringify(comRegra.problemas));
console.log(comRegra.valor.validar());
// [{ regra: "toda_pessoa_tem_nome", severidade: "erro",
//    mensagem: "Pessoa sem nome", pessoas: ["semnome"] }]
```

Uma regra com opções pode vir de uma função que devolve esse objeto. Um id igual ao de uma regra padrão a substitui. Ids repetidos entre regras do app são recusados.

### Severidades

Regras desligadas nem são executadas. Ids desconhecidos são recusados:

```js
const configurada = criarArvore(dados, {
  severidades: {
    genitor_nasce_antes_do_filho: "desligada",
    falecimento_depois_do_nascimento: "aviso",
  },
});
console.log(configurada.ok && configurada.valor.validar());
```

### Margem das datas aproximadas

O padrão é 5 anos. O app pode escolher um inteiro não negativo:

```js
import { ano, porVoltaDe, vemAntesDe } from "parentela";
console.log(vemAntesDe(porVoltaDe(1930), ano(1932))); // talvez
console.log(vemAntesDe(porVoltaDe(1930), ano(1932), { toleranciaPorVoltaDe: 1 })); // sim
```

### Exportadores

Este CSV escreve uma linha por pessoa. Os ganchos recebem a visão de leitura:

```js
import { criarExportador } from "parentela";
const campoCsv = (valor) => '"' + String(valor).replaceAll('"', '""') + '"';
const csv = criarExportador({
  inicio: () => "id,nome",
  pessoa: (pessoa) => [pessoa.id, pessoa.nome ?? ""].map(campoCsv).join(","),
  familia: () => "",
});
console.log(csv(arvore));
```

O exemplo completo em outro domínio está em
[exemplos/rebanho/](https://github.com/TobiasTac/parentela/tree/main/exemplos/rebanho).

## Erros

- **Dado mal formado** faz `criarArvore` devolver `{ ok: false, problemas }`, com `code`, `mensagem` e `onde`.
  Exemplo: `criarArvore({ pessoas: [], filiacoes: [], unioes: [], campoDesconhecido: true })`.
- **Escrita inválida** lança `ErroParentela` com `code` e preserva o estado da árvore.
  Exemplo: `arvore.adicionarFiliacao({ genitor: lucas, filho: maria, tipo: "biologica" })` lança `CICLO`.
- **Dado estranho, mas possível** entra na árvore e aparece em `arvore.validar()`.
  Exemplo: nascimento de um filho anterior ao do genitor gera problema no relatório.

O programa decide pelo `code`; mensagens para usuários são responsabilidade do app.
Os 11 códigos são `ID_DUPLICADO`, `PESSOA_NAO_ENCONTRADA`, `UNIAO_NAO_ENCONTRADA`,
`FILIACAO_NAO_ENCONTRADA`, `CICLO`, `FILIACAO_DUPLICADA`, `CONJUGES_IGUAIS`,
`PESSOA_COM_VINCULOS`, `DADO_INVALIDO`, `OPCAO_INVALIDA` e `REGRA_FALHOU`.
Veja [docs/adr/0005-erros-e-validacao.md](https://github.com/TobiasTac/parentela/blob/main/docs/adr/0005-erros-e-validacao.md).

**Chame os métodos pela árvore**, como `arvore.parentesco(lucas, rosa)`.
Uma cópia com spread perde os métodos do protótipo, e um método desestruturado perde a instância.

## Exemplos

Após clonar o repositório, rode os programas de terminal. Cada comando instala as dependências,
compila a lib e o consumidor TypeScript e executa o exemplo:

```bash
npm run demo:familia
npm run exemplo:rebanho
```

A família mostra parentescos, relatório, entrada recusada e `CICLO`; também salva `familia.mmd`.
O rebanho personaliza nomes e aponta a cria de pais parentes. Amostra da saída:

```text
Rosa é bisavó de Lucas, grau 3, é parente pela lei.
Beatriz é prima de segundo grau de Lucas, grau 6, não é parente pela lei.
Brisa (brinco 1042) é vaca mãe de Dourado (brinco 1060).
[erro] consanguinidade: Lua (brinco 1090) tem pais parentes em 2º grau...
```

## Escopo da 0.1.0

O núcleo P0 reúne árvore em memória e conversão JSON, pessoas e vínculos com escritas atômicas,
datas incertas, consultas por geração, parentesco por filiação, quatro regras de validação,
extensões por opções e exportação Mermaid.
Veja [docs/adr/0001-escopo.md](https://github.com/TobiasTac/parentela/blob/main/docs/adr/0001-escopo.md).

O P1 segue esta ordem: afinidade e cônjuges no parentesco, mais regras e pacote jurídico,
CLI, exportação GEDCOM, CI dos consumidores e referência TypeDoc.
O que entrar antes do lançamento pode compor a 0.1.0; o restante fica para versões seguintes.

O P2 prevê importação GEDCOM tolerante, eventos, linhagem legal de adoção,
todos os parentescos entre duas pessoas, busca sem acentos e junção de duplicatas,
adapters de armazenamento, nomes em inglês e publicação no npm.

Gravação, telas, usuários e permissões, histórico, mensagens ao usuário e dados próprios
ficam com o app. A biblioteca calcula relações e não calcula herança.
Os contratos dos ADRs 0002 a 0008 só mudam com um ADR novo.
A 1.0 sai quando o P1 estiver completo, sem mudança de contrato.
Campos desconhecidos no JSON são recusados: dados gravados por uma versão mais nova
podem ser incompatíveis com uma versão antiga.

## Desenvolvimento

```bash
git clone https://github.com/TobiasTac/parentela.git
cd parentela
npm install
npm run check
npm run test:watch
npm run coverage
```

O `check` roda lint, dependências entre módulos, formatação, tipos, testes e build.
No Windows, use `npm.cmd` se o PowerShell bloquear `npm.ps1`.
Para um clone com as mesmas quebras de linha do CI, use `git -c core.autocrlf=false clone`
seguido da URL acima. Isso evita que o Prettier recuse arquivos convertidos para CRLF.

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

Contribua com uma branch por card, um PR revisado pelo outro integrante e o CI verde.
A direção das dependências está em
[docs/adr/0007-pastas-dependencias-e-divisao.md](https://github.com/TobiasTac/parentela/blob/main/docs/adr/0007-pastas-dependencias-e-divisao.md).

## Documentação

- [docs/adr/](https://github.com/TobiasTac/parentela/tree/main/docs/adr) contém as decisões aceitas.
- [docs/familia.md](https://github.com/TobiasTac/parentela/blob/main/docs/familia.md) descreve a família de teste e o gabarito.
- Os READMEs de [exemplos/familia/](https://github.com/TobiasTac/parentela/tree/main/exemplos/familia) e [exemplos/rebanho/](https://github.com/TobiasTac/parentela/tree/main/exemplos/rebanho) explicam as demonstrações.
- O relatório em PDF será vinculado aqui quando for adicionado ao repositório.

## Licença

MIT. Consulte [LICENSE](https://github.com/TobiasTac/parentela/blob/main/LICENSE).
