# 0006. Pontos de extensão: o que o app troca e como

Data: 2026-11-25 · Status: proposta

## Contexto

A mesma lib precisa servir a uma família em português, a um rebanho com outro vocabulário e a apps
que ainda não existem. Este ADR fixa o que o app pode trocar sem mexer na lib, e por qual mecanismo.
Tudo entra pelas opções de `criarArvore` ou por funções que a lib exporta. Os dados do app já têm
lugar no `extras` (ADR 0004).

## Decisão

### Os pontos

| Ponto                    | Como o app troca                                                   | O que a lib traz                                        | Padrão          |
| ------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------- | --------------- |
| Nomes de parentesco      | `nomes: (relacao) => string`                                       | `ptBR`, o padrão                                        | Strategy        |
| Linhagem                 | `linhagem`: função que recebe as filiações e devolve as que contam | `todasAsFiliacoes`, o padrão, e `soBiologicas`          | Strategy        |
| Regras de validação      | `regras`: objetos que implementam `RegraDeValidacao`               | As regras padrão e o pacote `regrasDoDireitoBrasileiro` | Plug-in         |
| Severidades              | `severidades`: mapa por id de regra                                | A severidade padrão de cada regra                       | Configuração    |
| Margem do "por volta de" | `toleranciaPorVoltaDe`: número de anos                             | Um valor padrão                                         | Configuração    |
| Formatos de exportação   | `criarExportador({ inicio, pessoa, familia, fim })`                | Mermaid e, depois, GEDCOM, feitos do mesmo jeito        | Template Method |

A árvore em si é criada por `criarArvore(dados, opcoes)` (Factory) e usada pela interface `Arvore`
(Facade), como define o ADR 0002.

### Nomes de parentesco

- Uma função que recebe a `Relacao` do ADR 0008 e devolve o texto.
- Um app que só quer trocar alguns nomes trata os casos dele e delega o resto ao `ptBR`.

### Linhagem

- `todasAsFiliacoes` conta todo vínculo guardado: biológico, adotivo e socioafetivo.
- `soBiologicas` conta só o biológico, como pede o rebanho ou uma regra de consanguinidade.
- A linhagem vale para a árvore toda e pode mudar numa consulta: `genitores`, `filhos`,
  `ancestrais`, `descendentes`, `descendeDe`, `grau` e `parentesco` aceitam `{ linhagem }`. Essa é a única opção
  que muda por chamada.
- A detecção de ciclo ignora a linhagem e olha todos os vínculos.

### Regras de validação

- Uma regra é um objeto com `id`, `severidadePadrao` (`"erro"` ou `"aviso"`) e
  `verificar(arvore)`. Ela recebe uma visão somente leitura da árvore e devolve achados (mensagem,
  pessoas e se é incerto). A lib monta o problema do relatório com o id e a severidade configurada.
- As regras padrão entram pelo mesmo caminho. Uma regra do app com o id de uma regra padrão a
  substitui: é assim que se mudam os limites de `intervalo_entre_geracoes`.
- Regra com opções vem de uma função que a cria: `consanguinidade({ grauMaximo: 2 })`.
- Pacotes de regras ficam desligados até o app passá-los em `regras`.
- `severidades` aceita `"erro"`, `"aviso"` ou `"desligada"`. Id desconhecido ou tolerância negativa
  são recusados na criação, com `OPCAO_INVALIDA` (ADR 0005).
- A regra de consanguinidade fica no exemplo do rebanho, escrita como plug-in do app, e não na lib.

### Exportação e importação

- Mermaid (`parentela/mermaid`) e GEDCOM (`parentela/gedcom`) usam o mesmo `criarExportador` que um
  app usaria. A lib percorre a árvore, agrupa pessoas em famílias e chama os ganchos.
- Um importador, quando existir, devolve os dados do ADR 0004, e a árvore sai de `criarArvore`
  (Adapter).

### Fora por enquanto

- **Eventos de mudança.** Acrescentá-los depois não quebra ninguém (ADR 0001, P2).
- **Armazenamento.** Fica com o app (ADR 0002).

### Como fica

```ts
// A família: nomes em português e as regras do direito brasileiro
const opcoesDaFamilia: OpcoesDaArvore = {
  nomes: ptBR,
  regras: [...regrasDoDireitoBrasileiro],
};

// O rebanho: outro vocabulário, só a linhagem biológica e uma regra própria
const opcoesDoRebanho: OpcoesDaArvore = {
  nomes: nomesDeCriacao, // escrito pelo app; delega ao ptBR o que não muda
  linhagem: soBiologicas,
  regras: [consanguinidade({ grauMaximo: 2 })],
  severidades: { intervalo_entre_geracoes: "desligada" },
  toleranciaPorVoltaDe: 1,
};

// Uma regra do app: implementa a interface e só lê a árvore
function consanguinidade(opcoes: { readonly grauMaximo: number }): RegraDeValidacao {
  return {
    id: "consanguinidade",
    severidadePadrao: "erro",
    verificar(arvore) {
      const achados: Achado[] = [];
      for (const cria of arvore.pessoas()) {
        const [a, b] = arvore.genitores(cria.id, { linhagem: soBiologicas });
        if (a === undefined || b === undefined) continue;
        const grau = arvore.grau(a.id, b.id, { linhagem: soBiologicas });
        if (grau !== undefined && grau <= opcoes.grauMaximo) {
          achados.push({
            mensagem: `Pais parentes em ${String(grau)}º grau`,
            pessoas: [cria.id, a.id, b.id],
          });
        }
      }
      return achados;
    },
  };
}
```

## Consequências

- Um app muda o comportamento da lib só com opções e plug-ins, sem mexer nela.
- As regras padrão e os exportadores da lib usam os próprios pontos de extensão, então os testes
  deles testam os pontos também.
- Nenhum plug-in corrompe a árvore, porque as regras só leem.
- As interfaces que o app implementa (regra, ganchos, nomes, linhagem) só crescem com membros
  opcionais. Um membro obrigatório novo quebra quem já implementou e é mudança major.
- As consultas que aceitam `{ linhagem }` precisam de testes com as duas linhagens.
