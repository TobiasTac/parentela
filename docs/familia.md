# Família de teste

Esta é a família que os testes da Parentela usam (a _fixture_). São 18 pessoas em 4 gerações.
Cada uma está aqui por um motivo, anotado na tabela de pessoas. O id de cada pessoa (`lucas`,
`rosa`) é o nome usado nos testes, nos PRs e nas conversas da dupla.

A família não tem nenhum erro de validação: as datas são coerentes entre si (todo filho nasce
depois dos pais, ninguém casa antes dos 18). Ela serve para testar o caminho feliz. Os casos de
erro precisam de outras árvores.

## Árvore

```mermaid
flowchart TD
    %% Geração 1: bisavós
    jose["José<br/>jose · 1925–1995"]
    rosa["Rosa<br/>rosa · c. 1930"]
    antonio["Antônio<br/>antonio · 1927–2001"]
    benedita["Benedita<br/>benedita · 1929"]
    c1(["casamento 1950"])
    c2(["casamento 1948"])
    jose --- c1
    rosa --- c1
    antonio --- c2
    benedita --- c2

    %% Geração 2
    francisca["Francisca<br/>francisca · 1952"]
    joao["João<br/>joao · 1955"]
    pedro["Pedro<br/>pedro · 1950"]
    marta["Marta<br/>marta · 1957"]
    helena["Helena<br/>helena · 1962"]
    c1 --> francisca
    c1 --> joao
    c2 --> pedro
    c3(["casamento 1973"])
    c4(["casamento 1978–1988<br/>divórcio"])
    c5(["casamento 1990"])
    pedro --- c3
    francisca --- c3
    marta -.- c4
    joao -.- c4
    joao --- c5
    helena --- c5

    %% Geração 3
    maria["Maria<br/>maria · 1975"]
    tiago["Tiago<br/>tiago · 1990<br/>adotado em 1992"]
    ana["Ana<br/>ana · 1980"]
    semnome["(sem nome)<br/>semnome · sexo e data desconhecidos"]
    davi["Davi<br/>davi · 1992"]
    carlos["Carlos<br/>carlos · 1973"]
    rafael["Rafael<br/>rafael · 1978"]
    c3 --> maria
    c3 -.-> tiago
    c4 --> ana
    c4 --> semnome
    c5 --> davi
    c6(["casamento 2000"])
    c7(["união estável 2005"])
    carlos --- c6
    maria --- c6
    ana --- c7
    rafael --- c7

    %% Geração 4: bisnetos
    lucas["Lucas<br/>lucas · 2003"]
    beatriz["Beatriz<br/>beatriz · 2008"]
    c6 --> lucas
    c7 --> beatriz

    classDef incerto stroke-dasharray: 5 5
    class semnome incerto
```

Como ler: as caixas arredondadas são as uniões (casamento ou união estável), e delas saem os
filhos. Linha pontilhada sem seta: união que terminou. Seta pontilhada: adoção. Caixa tracejada:
pessoa sem nome.

## Pessoas

| id          | Nome       | Geração | Nascimento            | Pais                                 | Por que está aqui                                                        |
| ----------- | ---------- | ------- | --------------------- | ------------------------------------ | ------------------------------------------------------------------------ |
| `jose`      | José       | 1       | 1925, faleceu em 1995 | —                                    | Bisavô; tem data de falecimento                                          |
| `rosa`      | Rosa       | 1       | c. 1930               | —                                    | Data de nascimento aproximada                                            |
| `antonio`   | Antônio    | 1       | 1927, faleceu em 2001 | —                                    | Segundo casal de bisavós: Lucas tem bisavós pelos dois lados             |
| `benedita`  | Benedita   | 1       | 1929                  | —                                    | Idem                                                                     |
| `francisca` | Francisca  | 2       | 1952                  | jose, rosa                           | Irmã de João; avó de Lucas                                               |
| `joao`      | João       | 2       | 1955                  | jose, rosa                           | Divorcia e casa de novo, com filhos dos dois casamentos                  |
| `pedro`     | Pedro      | 2       | 1950                  | antonio, benedita                    | Liga as duas famílias ao casar com Francisca                             |
| `marta`     | Marta      | 2       | 1957                  | —                                    | Primeira esposa de João (divórcio)                                       |
| `helena`    | Helena     | 2       | 1962                  | —                                    | Segunda esposa de João                                                   |
| `maria`     | Maria      | 3       | 1975                  | francisca, pedro                     | Mãe de Lucas                                                             |
| `tiago`     | Tiago      | 3       | 1990                  | francisca, pedro, por adoção em 1992 | Filho adotivo                                                            |
| `ana`       | Ana        | 3       | 1980                  | joao, marta                          | Meia-irmã de Davi; mãe de Beatriz                                        |
| `semnome`   | (sem nome) | 3       | desconhecido          | joao, marta                          | A família sabe que existe, mas não sabe o nome nem o sexo                |
| `davi`      | Davi       | 3       | 1992                  | joao, helena                         | Meio-irmão de Ana e de `semnome`, por parte de pai                       |
| `carlos`    | Carlos     | 3       | 1973                  | —                                    | Marido de Maria: genro de Francisca (afinidade)                          |
| `rafael`    | Rafael     | 3       | 1978                  | —                                    | Companheiro de Ana, em união estável                                     |
| `lucas`     | Lucas      | 4       | 2003                  | maria, carlos                        | Bisneto de José e Rosa pelo lado de Francisca                            |
| `beatriz`   | Beatriz    | 4       | 2008                  | ana, rafael                          | Bisneta de José e Rosa pelo lado de João: prima de segundo grau de Lucas |

## Uniões

| Casal                  | Tipo          | Período                          | Caso que testa                              |
| ---------------------- | ------------- | -------------------------------- | ------------------------------------------- |
| `jose` e `rosa`        | Casamento     | Desde 1950; José faleceu em 1995 | Viuvez                                      |
| `antonio` e `benedita` | Casamento     | Desde 1948                       | Segundo casal da geração 1                  |
| `pedro` e `francisca`  | Casamento     | Desde 1973                       | Liga as duas famílias; adoção pelo casal    |
| `joao` e `marta`       | Casamento     | 1978 a 1988, divórcio            | União encerrada; os filhos continuam filhos |
| `joao` e `helena`      | Casamento     | Desde 1990                       | Segundo casamento: origem dos meio-irmãos   |
| `carlos` e `maria`     | Casamento     | Desde 2000                       | Afinidade: sogra, genro                     |
| `ana` e `rafael`       | União estável | Desde 2005                       | Outro tipo de união                         |

## Gabarito de parentesco

Leia cada linha assim: **Para** é o quê de **De**. Exemplo: em `lucas → rosa`, Rosa é a bisavó
de Lucas.

O grau segue o Código Civil. Em linha reta, conta as gerações; na colateral, sobe até o ancestral
comum e desce até o outro parente (art. 1.594). Na afinidade, vale o grau do parentesco com o
cônjuge: sogra é 1º grau, cunhado é 2º. Cônjuge não é parente, então não tem grau.

As linhas com algo em "Depende de" só têm resposta final depois da decisão indicada (veja a
próxima seção). Nelas, o gabarito mostra o que diz a lei, como ponto de partida.

| #   | De       | Para        | Parentesco esperado                               | Grau             | Depende de |
| --- | -------- | ----------- | ------------------------------------------------- | ---------------- | ---------- |
| 1   | `lucas`  | `maria`     | mãe                                               | 1                |            |
| 2   | `lucas`  | `francisca` | avó                                               | 2                |            |
| 3   | `lucas`  | `rosa`      | bisavó                                            | 3                |            |
| 4   | `lucas`  | `benedita`  | bisavó, pelo lado do avô Pedro                    | 3                |            |
| 5   | `maria`  | `joao`      | tio                                               | 3                |            |
| 6   | `joao`   | `maria`     | sobrinha                                          | 3                |            |
| 7   | `lucas`  | `joao`      | tio-avô                                           | 4                |            |
| 8   | `maria`  | `ana`       | prima                                             | 4                |            |
| 9   | `lucas`  | `beatriz`   | prima de segundo grau, no uso comum               | 6                | D7         |
| 10  | `ana`    | `davi`      | meio-irmão por parte de pai (irmão unilateral)    | 2                | D5         |
| 11  | `ana`    | `semnome`   | irmão ou irmã: o sexo não foi informado           | 2                | D4         |
| 12  | `davi`   | `semnome`   | meio-irmão ou meia-irmã por parte de pai          | 2                | D4, D5     |
| 13  | `maria`  | `tiago`     | irmão                                             | 2                | D1         |
| 14  | `tiago`  | `rosa`      | avó                                               | 2                | D1         |
| 15  | `lucas`  | `tiago`     | tio                                               | 3                | D1         |
| 16  | `joao`   | `marta`     | ex-esposa (não é parente)                         | sem grau         | D2         |
| 17  | `rosa`   | `jose`      | marido, falecido em 1995 (não é parente)          | sem grau         | D2         |
| 18  | `ana`    | `helena`    | madrasta                                          | 1, por afinidade | D6         |
| 19  | `carlos` | `francisca` | sogra                                             | 1, por afinidade | D6         |
| 20  | `maria`  | `rafael`    | não são parentes: ele é companheiro da prima dela | sem grau         | D6         |

## Decisões que o gabarito levanta

Cada pergunta abaixo se resolve num ADR; o número indica o card do quadro. Quando o ADR for aceito,
atualizem as linhas do gabarito que dependem dele.

**D1. A adoção conta como filiação plena no parentesco?**
Linhas 13 a 15 · ADR 0004 (modelo de dados)

Pela Constituição, os filhos, inclusive os adotivos, têm os mesmos direitos e qualificações, e são
proibidas designações discriminatórias relativas à filiação (art. 227, § 6º). A adoção dá ao
adotado a condição de filho e o desliga dos pais e parentes biológicos, salvo os impedimentos para
o casamento (ECA, art. 41). Por isso o gabarito trata Tiago como irmão de Maria.

- A lib guarda o tipo do vínculo (biológico ou adotivo), mesmo calculando igual?
- O cálculo pode usar só os vínculos biológicos? Um app de genética ou de controle de rebanho
  precisaria disso.
- Se os pais biológicos de Tiago fossem cadastrados, eles continuariam sendo "pais" para a lib?
  **D2. O que acontece com uma união que terminou?**
  Linhas 16 e 17 · ADR 0004 (modelo de dados)

- Divórcio: a união continua registrada, com data de fim e motivo, ou é apagada?
- Viuvez: a morte encerra a união? Rosa → José é "marido", "falecido marido" ou "ex-marido"?
- Na linha reta, a afinidade não acaba com o fim do casamento (Código Civil, art. 1.595, § 2º).
  Então Rosa continua sendo sogra de Marta? A lib segue a lei aqui?
  **D3. Como representar "c. 1930"?**
  Rosa e `semnome`, que não tem data nenhuma · ADR 0004 (modelo de dados)

- Opções: só o ano; um intervalo (1925 a 1935); a data mais um campo de precisão (exata, mês, ano,
  aproximada, desconhecida); texto livre.
- Isso decide como a validação compara datas ("Rosa nasceu antes de Francisca?") e como a data
  vai para os arquivos exportados.
  **D4. Pessoa sem nome e sexo não informado.**
  Linhas 11 e 12 · ADR 0004 (modelo de dados)

- O nome é opcional no tipo, ou obrigatório com um texto padrão?
- Como a pessoa aparece numa lista: "(sem nome)", "Filho de João e Marta", outra forma?
- Sem sexo informado, como nomear o parentesco: "irmão ou irmã", "irmã(o)", um termo neutro?
  **D5. Meio-irmão é um parentesco próprio ou "irmão" com um detalhe?**
  Linhas 10 e 12 · ADR 0004 (modelo de dados)

Na herança, o Código Civil distingue irmãos bilaterais (mesmo pai e mesma mãe) de unilaterais (só
o pai ou só a mãe em comum): o unilateral herda metade do que herda o bilateral (art. 1.841).

- Opções: um parentesco próprio; "irmão" com um campo dizendo se é meio e por parte de quem;
  só um nome diferente.
- Se um dos irmãos tem só um dos pais cadastrado, dá para afirmar que é meio-irmão?
  **D6. A afinidade entra na lib? E até onde?**
  Linhas 18 a 20 · ADR 0001 (escopo)

O Código Civil limita a afinidade aos ascendentes, descendentes e irmãos do cônjuge ou companheiro
(art. 1.595, § 1º). Por isso Rafael não é parente de Maria.

- Opções: fica fora do escopo (só sangue e adoção); entra seguindo a lei; entra com o limite
  configurável pelo app.
  **D7. Grau legal ou nome do uso comum?**
  Linha 9 · ADR 0001 (escopo), ou 0006 (pontos de extensão) se ficar configurável

"Prima de segundo grau" é como a família chama, mas pelo Código Civil Lucas e Beatriz são de 6º
grau. E o parentesco colateral só vai até o 4º grau (art. 1.592), então, pela lei, eles nem são
parentes.

- A lib calcula qualquer distância e informa se o parentesco existe pela lei?
- Para no 4º grau?
- Deixa o limite configurável?
- O nome segue o uso comum e o grau segue a lei, ou os dois seguem a mesma regra?
  **D8. Em que direção a lib responde?**
  Todas as linhas · ADR 0002 (estilo da API)

Este gabarito lê "Para é o quê de De": Rosa é bisavó de Lucas. A função da lib pode responder
ao contrário ("De é o quê de Para": Lucas é bisneto de Rosa).

- Qual das duas leituras a função usa?
- Como os nomes da função e dos parâmetros deixam essa direção óbvia para quem usa a lib, sem
  precisar abrir a documentação?

## Fontes

- [Código Civil, Lei nº 10.406/2002 (Planalto)](https://planalto.gov.br/ccivil_03/leis/2002/L10406compilada.htm): arts. 1.591 a 1.595 (parentesco, graus e afinidade) e art. 1.841 (irmãos bilaterais e unilaterais).
- [Estatuto da Criança e do Adolescente, art. 41 (LegJur)](https://www.legjur.com/legislacao/nivel/lei_00080691990/-subsecao-iv-da-adocao): efeitos da adoção.
- Constituição Federal, art. 227, § 6º: igualdade entre os filhos.
