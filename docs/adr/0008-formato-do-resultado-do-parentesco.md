# 0008. Formato do resultado do parentesco

Data: 2026-11-26 · Status: aceita

## Contexto

`arvore.parentesco(de, para)` é a consulta principal da Parentela, e o resultado dela é API
pública. Ele também é a entrada dos nomes de parentesco (`nomes: (relacao) => string`, ADR 0006).
Quem usa precisa de coisas diferentes: o app mostra o nome e destaca o caminho, as regras olham o
grau e o tipo de linha, o rebanho escreve outros nomes a partir dos mesmos dados, e os testes
conferem a estrutura sem depender do idioma.

## Decisão

### As regras

- **Direção: "para é o quê de de".** `parentesco(lucas, rosa)` devolve "bisavó": Rosa é bisavó de
  Lucas. Os nomes dos parâmetros deixam a direção visível no autocomplete.
- **Um objeto com o nome e os dados.** O app mostra `nome` e decide por `relacao`, `grau` e
  `parenteNaLei`. O `caminho` vai de `de` até `para`.
- **Grau pelo Código Civil** (art. 1.594): gerações até o parente na linha reta; na colateral,
  subindo até o ancestral comum e descendo até o outro. Entre cônjuges não há grau.
- **Qualquer distância é calculada.** `parenteNaLei` diz se a lei reconhece o parentesco: linha
  reta em qualquer grau, colateral até o 4º (art. 1.592) e afinidade dentro do art. 1.595. Na
  afinidade colateral (cunhados), ele deixa de valer quando a união termina; na linha reta,
  continua (§ 2º). Cônjuge não é parente: entre cônjuges, é falso.
- **Ligação e lado são detalhes da relação de sangue.** `ligacao` (bilateral ou unilateral) só
  aparece em colaterais e só quando os dados permitem afirmar: "unilateral" exige que os dois
  tenham os dois genitores cadastrados e só um em comum. `lado` é o genitor de `de` por onde o
  caminho passa, e só aparece quando todos os caminhos mais curtos passam por ele e o sexo dele é
  feminino ou masculino. Entre irmãos bilaterais não há lado.
- **Adoção não aparece no resultado.** Pela igualdade entre os filhos (Constituição, art. 227,
  § 6º), o resultado não marca se o caminho passa por uma adoção. Quem precisar olha o `caminho` e
  as filiações.
- **Sem parentesco, `undefined`.** A mesma pessoa é `mesma_pessoa`, com grau 0. Quando há mais de
  um parentesco, vem o mais próximo, nesta ordem: mesma pessoa, cônjuge, sangue e afinidade, com o
  menor grau. Uma consulta `parentescos(de, para)` com todos pode vir depois (ADR 0001, P2).
- **`grau(de, para)`** devolve só o número, para quem não precisa do resto.

### O formato

```ts
type Lado = "paterno" | "materno";
type Ligacao = "bilateral" | "unilateral";
type SituacaoDaUniao = "vigente" | "encerrada" | "viuvez";

type Relacao =
  | { readonly tipo: "mesma_pessoa" }
  | {
      readonly tipo: "sangue";
      readonly subida: number; // gerações de `de` até o ancestral comum
      readonly descida: number; // gerações do ancestral comum até `para`
      readonly sexo?: Sexo; // de `para`
      readonly lado?: Lado; // o genitor de `de` por onde o caminho passa
      readonly ligacao?: Ligacao; // só em colaterais
    }
  | {
      readonly tipo: "conjuge";
      readonly sexo?: Sexo;
      readonly uniao: TipoUniao;
      readonly situacao: SituacaoDaUniao;
    }
  | {
      readonly tipo: "afinidade";
      // "parente_do_conjuge": `para` é parente do cônjuge de `de` (sogra, enteado, cunhado)
      // "conjuge_do_parente": `para` é cônjuge de um parente de `de` (madrasta, genro, cunhado)
      readonly forma: "parente_do_conjuge" | "conjuge_do_parente";
      readonly subida: number;
      readonly descida: number;
      readonly sexo?: Sexo;
      readonly situacao: SituacaoDaUniao; // da união que cria a afinidade
    };

interface Parentesco {
  readonly nome: string; // dos nomes de parentesco configurados (ADR 0006)
  readonly relacao: Relacao;
  readonly grau?: number; // pelo Código Civil; ausente entre cônjuges
  readonly parenteNaLei: boolean;
  readonly caminho: readonly IdPessoa[]; // de `de` até `para`
}

interface ConsultasDeParentesco {
  /** O que `para` é de `de`: `parentesco(lucas, rosa)` devolve "bisavó". */
  parentesco(de: IdPessoa, para: IdPessoa, opcoes?: OpcoesDeConsulta): Parentesco | undefined;
  grau(de: IdPessoa, para: IdPessoa, opcoes?: OpcoesDeConsulta): number | undefined;
}
```

Na afinidade, a subida e a descida são medidas entre `de` e o parente: o parente do cônjuge, na
forma `parente_do_conjuge`, ou o parente cujo cônjuge é `para`, na forma `conjuge_do_parente`.

Na afinidade, a subida e a descida são medidas entre `de` e o parente: o parente do cônjuge, na
forma `parente_do_conjuge`, ou o parente cujo cônjuge é `para`, na forma `conjuge_do_parente`.

### Os nomes do `ptBR`

- Sem sexo informado, ou com `"outro"`, os dois termos: "irmão ou irmã", "meio-irmão ou meia-irmã
  por parte de pai".
- O lado só aparece no nome dos parentes unilaterais ("meio-irmão por parte de pai").
- União desfeita põe "ex-" no nome (ex-esposa, ex-sogra); a viuvez não muda o nome.
- Colaterais distantes e distâncias diferentes nos dois lados, como o filho de um primo, seguem uma
  regra documentada no próprio `ptBR`.

### A família de teste neste formato

O `sexo` é o de `para` e não aparece na tabela. Sangue (2, 1) quer dizer subida 2 e descida 1. A
tabela é a expectativa dos testes; a família está em `docs/familia.md`.

| #   | De → Para          | Relação                                       | Lado    | Ligação    | Grau     | Parente pela lei | Nome no `ptBR`                           |
| --- | ------------------ | --------------------------------------------- | ------- | ---------- | -------- | ---------------- | ---------------------------------------- |
| 1   | lucas → maria      | Sangue (1, 0)                                 | materno | —          | 1        | sim              | mãe                                      |
| 2   | lucas → francisca  | Sangue (2, 0)                                 | materno | —          | 2        | sim              | avó                                      |
| 3   | lucas → rosa       | Sangue (3, 0)                                 | materno | —          | 3        | sim              | bisavó                                   |
| 4   | lucas → benedita   | Sangue (3, 0)                                 | materno | —          | 3        | sim              | bisavó                                   |
| 5   | maria → joao       | Sangue (2, 1)                                 | materno | bilateral  | 3        | sim              | tio                                      |
| 6   | joao → maria       | Sangue (1, 2)                                 | —       | bilateral  | 3        | sim              | sobrinha                                 |
| 7   | lucas → joao       | Sangue (3, 1)                                 | materno | bilateral  | 4        | sim              | tio-avô                                  |
| 8   | maria → ana        | Sangue (2, 2)                                 | materno | bilateral  | 4        | sim              | prima                                    |
| 9   | lucas → beatriz    | Sangue (3, 3)                                 | materno | bilateral  | 6        | não              | prima de segundo grau                    |
| 10  | ana → davi         | Sangue (1, 1)                                 | paterno | unilateral | 2        | sim              | meio-irmão por parte de pai              |
| 11  | ana → semnome      | Sangue (1, 1)                                 | —       | bilateral  | 2        | sim              | irmão ou irmã                            |
| 12  | davi → semnome     | Sangue (1, 1)                                 | paterno | unilateral | 2        | sim              | meio-irmão ou meia-irmã por parte de pai |
| 13  | maria → tiago      | Sangue (1, 1)                                 | —       | bilateral  | 2        | sim              | irmão                                    |
| 14  | tiago → rosa       | Sangue (2, 0)                                 | materno | —          | 2        | sim              | avó                                      |
| 15  | lucas → tiago      | Sangue (2, 1)                                 | materno | bilateral  | 3        | sim              | tio                                      |
| 16  | joao → marta       | Cônjuge, casamento, encerrada                 | —       | —          | sem grau | não              | ex-esposa                                |
| 17  | rosa → jose        | Cônjuge, casamento, viuvez                    | —       | —          | sem grau | não              | marido                                   |
| 18  | ana → helena       | Afinidade, cônjuge do parente (1, 0), vigente | —       | —          | 1        | sim              | madrasta                                 |
| 19  | carlos → francisca | Afinidade, parente do cônjuge (1, 0), vigente | —       | —          | 1        | sim              | sogra                                    |
| 20  | maria → rafael     | Nenhuma (`undefined`)                         | —       | —          | —        | —                | —                                        |

Na linha 4, o caminho é `["lucas", "maria", "pedro", "benedita"]`: Benedita é bisavó de Lucas pelo
lado do avô Pedro.

## Consequências

- Os testes conferem a estrutura e o nome, linha por linha, com a tabela acima.
- As funções de nomes recebem tudo de que precisam, sem recalcular nada.
- As regras de validação usam `grau` e `parenteNaLei` direto.
- A lib calcula ligação e lado para qualquer colateral, e não só para irmãos.
- Depois da 1.0, os quatro tipos de `Relacao` ficam congelados: um tipo novo é mudança major. Por
  isso `mesma_pessoa`, cônjuge e afinidade já estão no tipo, mesmo que cônjuge e afinidade só sejam
  calculados depois (ADR 0001, P1).
