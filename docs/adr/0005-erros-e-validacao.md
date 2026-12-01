# 0005. Erros e validação: o que lança e o que vira relatório

Data: 2026-11-25 · Status: aceita

## Contexto

A Parentela recebe dados de três jeitos: um JSON inteiro de fora (`criarArvore`), escritas uma a
uma e regras que olham a árvore toda. Dados de família são incertos e às vezes contraditórios, e
quem decide o que fazer com um dado estranho é o app. Este ADR separa o que a lib recusa do que ela
só aponta, e define a forma dos erros.

## Decisão

### Três caminhos

| Situação                          | O que a lib faz                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Escrita que quebra uma invariante | Lança `ErroParentela` e não muda nada na árvore                                                               |
| `criarArvore` com dados inválidos | Não lança: devolve `{ ok: false, problemas }`, com todos os problemas de uma vez; nunca há árvore pela metade |
| Dado estranho, mas possível       | Aceita. `validar()` aponta no relatório, quando o app pedir                                                   |

- **Escritas.** Cada escrita valida tudo antes de mudar. Para não depender de `try/catch`, o app
  pode perguntar antes com `temPessoa` e `descendeDe`.
- **`criarArvore(dados: unknown, opcoes?)`.** O JSON vem de fora, então a lib não confia no tipo e
  confere tudo. Devolve um `Resultado<Arvore>`: `{ ok: true, valor }` ou `{ ok: false, problemas }`.
  Cada `ProblemaNosDados` traz `code`, `mensagem` e `onde`, o lugar no dado como texto
  (`"pessoas[3].nascimento.mes"`). A coleta roda em fases
  (formato, ids, referências, ciclos), e cada fase só olha o que passou na anterior, para um erro
  não gerar outros em cascata.
- **Remover uma pessoa com vínculos é recusado** (`PESSOA_COM_VINCULOS`): nada some sem o app pedir.

### O erro

- Uma só classe, `ErroParentela`, com um `code` estável. O app decide pelo `code`; a mensagem é
  texto em português para quem programa e pode melhorar a qualquer momento.
- Cada método documenta com `@throws` os códigos que pode lançar. Um erro causado por outro guarda a
  origem em `cause`.
- Códigos novos podem surgir em versões minor, então o `switch` do app precisa de um caso padrão.
- O que o app precisa ler de um erro vai em `detalhes`, tipados por código em `DetalhesDoErro`, e
  nunca só na mensagem. O `CICLO` traz `{ caminho }`: a descendência que já existe, do filho até o
  genitor (`["maria", "lucas"]` quando Lucas seria genitor de Maria). Um código ganha detalhes numa
  versão minor.

### Códigos

| Código                    | Quando                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `ID_DUPLICADO`            | Pessoa ou união com um id que já existe                                                       |
| `PESSOA_NAO_ENCONTRADA`   | Consulta, filiação ou união com um id de pessoa que não existe                                |
| `UNIAO_NAO_ENCONTRADA`    | Atualizar ou remover uma união que não existe                                                 |
| `FILIACAO_NAO_ENCONTRADA` | Remover uma filiação que não existe                                                           |
| `CICLO`                   | Filiação que faria alguém ser ancestral de si mesmo                                           |
| `FILIACAO_DUPLICADA`      | O mesmo par de genitor e filho duas vezes                                                     |
| `CONJUGES_IGUAIS`         | União de uma pessoa com ela mesma                                                             |
| `PESSOA_COM_VINCULOS`     | Remover uma pessoa que ainda tem filiações ou uniões                                          |
| `DADO_INVALIDO`           | Campo fora do formato: mês 13, tipo desconhecido, "entre" invertido, `extras` que não é JSON  |
| `OPCAO_INVALIDA`          | Opção de configuração errada, como id de regra desconhecido ou tolerância negativa (ADR 0006) |
| `REGRA_FALHOU`            | Uma regra de validação lançou um erro; o original fica em `cause`                             |

### O relatório

- `validar()` roda sob demanda e nunca bloqueia nada. Devolve uma lista de `ProblemaDeValidacao`,
  cada um com `regra`, `severidade`, `mensagem` e as `pessoas` envolvidas. `Severidade` é `"erro"`
  ou `"aviso"`.
- São dois tipos porque são duas situações: um `ProblemaNosDados` quer dizer que não existe árvore;
  um `ProblemaDeValidacao` aponta algo estranho numa árvore que existe.
- A ordem é estável: por regra e depois por id. Dá para comparar relatórios em testes.
- Quando uma comparação de datas dá "talvez", o problema sai como aviso, e a mensagem diz que é
  possível, e não certo.

### Regras ligadas por padrão

| Regra                                                  | Severidade padrão | Exemplo na família de teste                                 |
| ------------------------------------------------------ | ----------------- | ----------------------------------------------------------- |
| `genitor_nasce_antes_do_filho` (só filiação biológica) | erro              | Maria nascida em 1950, antes de Francisca (1952)            |
| `falecimento_depois_do_nascimento`                     | erro              | José falecido em 1920, tendo nascido em 1925                |
| `no_maximo_dois_genitores_biologicos`                  | erro              | Helena como genitora biológica de Ana, além de João e Marta |
| `adocao_depois_do_nascimento`                          | erro              | Adoção de Tiago em 1988; ele nasceu em 1990                 |
| `uniao_termina_depois_de_comecar`                      | erro              | União de João e Marta com início em 1988 e fim em 1978      |
| `intervalo_entre_geracoes` (limites configuráveis)     | aviso             | Helena nascida em 1985: teria 7 anos quando Davi nasceu     |

As quatro primeiras são do núcleo da 0.1.0; as duas últimas vêm depois (ADR 0001).

### Regras em pacotes opcionais

Ficam desligadas até o app passá-las.

| Regra                          | Para quem                        | O que verifica                                                                                                                             |
| ------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `consanguinidade`              | Rebanho (no exemplo, não na lib) | Cria cujos pais são parentes até o grau configurado                                                                                        |
| `impedimento_de_casamento`     | `regrasDoDireitoBrasileiro`      | União entre ascendente e descendente, afins em linha reta, irmãos, colaterais até o 3º grau ou pessoa já casada (Código Civil, art. 1.521) |
| `diferenca_de_idade_na_adocao` | `regrasDoDireitoBrasileiro`      | Adotante com menos de 16 anos a mais que o adotado (ECA, art. 42, § 3º); sai como aviso, porque o STJ já admitiu exceções                  |

### Como o app usa

```ts
const resultado = criarArvore(dados);
if (!resultado.ok) {
  for (const p of resultado.problemas) console.error(p.onde, p.mensagem);
} else {
  const arvore = resultado.valor;

  if (!arvore.descendeDe(genitor, filho)) {
    arvore.adicionarFiliacao({ genitor, filho, tipo: "biologica" }); // perguntou antes
  }

  try {
    arvore.adicionarPessoa(pessoa);
  } catch (erro) {
    if (!(erro instanceof ErroParentela && erro.code === "ID_DUPLICADO")) throw erro;
  }

  for (const problema of arvore.validar()) {
    console.log(problema.severidade, problema.regra, problema.mensagem);
  }
}
```

## Consequências

- Nenhuma falha passa calada: ou lança, ou está dentro de um `Resultado` que o app precisa abrir.
- O CLI mostra todos os problemas de um arquivo de uma vez.
- Dados incertos entram, e o relatório aponta o que está estranho sem travar a árvore.
- O TypeScript não mostra o que lança: cada método precisa de `@throws` e de um teste por código.
- Testes: o relatório da família de teste é vazio; cada invariante tem um teste que confere o
  `code` e que `paraDados()` não mudou; cada regra tem um teste com a mudança da tabela; dados com
  três problemas diferentes devolvem os três, sem cascata.
