# 0004. Modelo de dados: pessoas, filiações, uniões, datas incertas e ids

Data: 2026-11-24 · Status: proposta

## Contexto

Este ADR define o formato dos dados que entram e saem da Parentela: o JSON que `criarArvore` recebe
e que `paraDados()` devolve. O formato precisa servir a famílias com adoção, multiparentalidade e
casais do mesmo sexo, e também a um rebanho, sem caso especial. Depois da 1.0, qualquer mudança
nele quebra quem usa.

## Decisão

### Estrutura

O JSON tem três listas de registros normalizados, ligados por id. Cada fato fica num lugar só, e
navegar (pais, filhos, ancestrais) é consulta da API.

```json
{
  "pessoas": [
    {
      "id": "rosa",
      "nome": "Rosa",
      "sexo": "feminino",
      "nascimento": { "tipo": "por_volta_de", "ano": 1930 }
    },
    { "id": "semnome" },
    { "id": "tiago", "nome": "Tiago", "nascimento": { "tipo": "em", "ano": 1990 } }
  ],
  "filiacoes": [
    {
      "genitor": "pedro",
      "filho": "tiago",
      "tipo": "adotiva",
      "desde": { "tipo": "em", "ano": 1992 }
    }
  ],
  "unioes": [
    {
      "id": "joao-marta",
      "conjuges": ["joao", "marta"],
      "tipo": "casamento",
      "inicio": { "tipo": "em", "ano": 1978 },
      "fim": { "data": { "tipo": "em", "ano": 1988 } }
    }
  ]
}
```

### Ids

- O app informa os ids; a lib não gera nenhum.
- Pessoa e união têm ids de tipos marcados, `IdPessoa` e `IdUniao`, para o compilador pegar um
  trocado pelo outro.
- Filiação não tem id: ela é identificada pelo par genitor e filho.

### Pessoa

| Campo         | Tipo                          | Obrigatório |
| ------------- | ----------------------------- | ----------- |
| `id`          | `IdPessoa`                    | Sim         |
| `nome`        | string                        | Não         |
| `sexo`        | `"feminino"` ou `"masculino"` | Não         |
| `nascimento`  | `DataIncerta`                 | Não         |
| `falecimento` | `{ data?: DataIncerta }`      | Não         |
| `extras`      | `Record<string, Json>`        | Não         |

- **Ausente significa desconhecido.** Não há valor especial para "não sei". A pessoa mínima é
  `{ "id": "semnome" }`, e o texto para exibi-la fica com o app.
- **Falecimento é um evento.** `falecimento: {}` diz que a pessoa morreu sem data conhecida; sem o
  campo, ela está viva ou não se sabe.
- **Sexo** só serve para escolher a palavra (tia ou tio). Sem ele, a lib usa os dois termos ("irmão
  ou irmã"). Em aberto: se entra um terceiro valor explícito para quem não é tratado por nenhum dos
  dois. Precisa ser decidido antes da 0.1.0, porque acrescentar um valor depois quebra quem trata
  todos os casos.

### Filiação

- **Um registro por par de genitor e filho:** `{ genitor, filho, tipo, desde? }`. Não há campos pai
  e mãe; "pai" é calculado pelo genitor e o sexo dele. Assim cabem duas mães, três genitores e
  adoção unilateral.
- **`tipo`** é `"biologica"`, `"adotiva"` ou `"socioafetiva"`. Por padrão, o cálculo trata os três
  igual (a linhagem muda isso, ADR 0006).
- **`desde`** é opcional: a data da adoção ou do reconhecimento.
- **"De criação" não é um tipo.** Sem reconhecimento, ela não gera parentesco; reconhecida, é
  socioafetiva.

### União

- **`{ id, conjuges: [a, b], tipo, inicio?, fim? }`**, com `tipo` `"casamento"` ou
  `"uniao_estavel"`. Os cônjuges são um par sem papéis (nada de marido e esposa).
- **`fim`** é um evento com data opcional, como o falecimento. A união não é apagada quando
  termina: a história fica.
- **A morte não fica na união.** Uma união sem `fim` com um cônjuge falecido terminou em viuvez,
  calculada pelo falecimento.

### Data incerta

```ts
type DataIncerta =
  | { readonly tipo: "em"; readonly ano: number; readonly mes?: number; readonly dia?: number }
  | { readonly tipo: "por_volta_de"; readonly ano: number }
  | { readonly tipo: "entre"; readonly de: number; readonly ate: number }
  | { readonly tipo: "antes_de"; readonly ano: number }
  | { readonly tipo: "depois_de"; readonly ano: number };
```

- Cada forma corresponde a uma do GEDCOM (`ABT`, `BET ... AND`, `BEF`, `AFT`).
- A margem do "por volta de" não fica no dado: é configuração (ADR 0006).
- Comparar duas datas dá sim, não ou talvez; a validação decide o que fazer com o talvez
  (ADR 0005).
- A lib oferece funções de atalho para criar datas, porque o literal é verboso.

### Dados do app

`extras` guarda o que só o app usa, como `{ "raca": "Nelore", "brinco": "1042" }` no rebanho. A lib
nunca lê, valida nem altera `extras`: só guarda e devolve.

## Consequências

- O mesmo formato serve a famílias e rebanhos, e entra e sai sem conversão.
- O compilador pega id trocado e forma de data esquecida num `switch`.
- "Os pais de Lucas" é uma consulta: a lib mantém índices por filho e por genitor.
- Comparar datas tem três respostas, e as regras de validação tratam o "talvez".
- Exportar para GEDCOM exige agrupar filiações e uniões em famílias (`FAM`). Casais do mesmo sexo
  não encaixam bem nos papéis `HUSB` e `WIFE` do 5.5.1.
- O app valida `extras` ao ler, porque ele chega como JSON genérico.
- "Separaram e voltaram" não cabe numa união; se for preciso, a união ganha uma lista de eventos,
  numa versão major.
