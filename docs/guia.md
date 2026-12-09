# Guia da Parentela

Este guia cobre o que o [README](../README.md) resume: os conceitos, as personalizações, os erros e o escopo de cada versão.

- [Base dos exemplos](#base-dos-exemplos)
- [Conceitos](#conceitos)
- [Personalizações](#personalizações)
- [Erros](#erros)
- [Exemplos completos](#exemplos-completos)
- [Escopo e roadmap](#escopo-e-roadmap)

## Base dos exemplos

Os trechos deste guia usam os `dados`, os ids e a `arvore` deste programa.
Salve como `exemplo.mjs` num projeto com a Parentela instalada e rode `node exemplo.mjs`.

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

**Chame os métodos pela árvore**, como `arvore.parentesco(lucas, rosa)`.
Uma cópia com spread perde os métodos do protótipo, e um método desestruturado perde a instância.

Em CommonJS, o Node também carrega a lib com `const { criarArvore } = require("parentela")`.
Apenas o Node é testado, no CI com as versões 22 e 24. O núcleo usa APIs JavaScript disponíveis em outros ambientes.

## Conceitos

| Conceito     | Representação                                                               |
| ------------ | --------------------------------------------------------------------------- |
| Pessoa       | Só `id` é obrigatório. Nome, sexo, nascimento e falecimento são opcionais.  |
| Filiação     | Par `genitor` e `filho`, com tipo `biologica`, `adotiva` ou `socioafetiva`. |
| União        | Dois cônjuges, tipo `casamento` ou `uniao_estavel`, início e fim opcionais. |
| Data incerta | `em`, `por_volta_de`, `entre`, `antes_de` ou `depois_de`.                   |
| `extras`     | Dados JSON do app, como raça e brinco, preservados na ida e volta.          |

Detalhes em [ADR 0004](adr/0004-modelo-de-dados.md).

## Personalizações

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

Os contratos dos pontos de extensão estão no [ADR 0006](adr/0006-pontos-de-extensao.md).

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
Veja o [ADR 0005](adr/0005-erros-e-validacao.md).

## Exemplos completos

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

Os READMEs de [exemplos/familia/](../exemplos/familia) e [exemplos/rebanho/](../exemplos/rebanho) explicam as demonstrações.
A família de teste e o gabarito de parentescos estão em [familia.md](familia.md).

## Escopo e roadmap

### Escopo da 0.1.0

O núcleo P0 reúne árvore em memória e conversão JSON, pessoas e vínculos com escritas atômicas,
datas incertas, consultas por geração, parentesco por filiação, quatro regras de validação,
extensões por opções e exportação Mermaid.
Veja o [ADR 0001](adr/0001-escopo.md).

Gravação, telas, usuários e permissões, histórico, mensagens ao usuário e dados próprios
ficam com o app. A biblioteca calcula relações e não calcula herança.

### Próximas versões

O P1 segue esta ordem: afinidade e cônjuges no parentesco, mais regras e pacote jurídico,
CLI, exportação GEDCOM, CI dos consumidores e referência TypeDoc.
Nenhum item do P1 entrou na 0.1.0; eles ficam para as versões seguintes.

O P2 prevê importação GEDCOM tolerante, eventos, linhagem legal de adoção,
todos os parentescos entre duas pessoas, busca sem acentos e junção de duplicatas,
adapters de armazenamento, nomes em inglês e publicação no npm.

### Estabilidade

Os contratos dos ADRs 0002 a 0008 só mudam com um ADR novo.
A 1.0 sai quando o P1 estiver completo, sem mudança de contrato.
Campos desconhecidos no JSON são recusados: dados gravados por uma versão mais nova
podem ser incompatíveis com uma versão antiga.
