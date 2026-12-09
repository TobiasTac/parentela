# 0001. Escopo: o que a Parentela faz e o que fica de fora

Data: 2026-11-27 · Status: aceita

## Contexto

A Parentela guarda uma árvore genealógica em memória e responde quem é parente de quem, em que
grau e por qual caminho. Ela poderia crescer em muitas direções, como ler arquivos de outros
programas, gravar a árvore ou aplicar regras jurídicas. Este ADR fixa o que a primeira versão faz,
o que vem depois e o que fica sempre com o app que usa a lib. Os detalhes de cada parte estão nos
ADRs 0002 a 0008.

## Decisão

A versão 0.1.0 entrega o núcleo (P0). Os próximos passos (P1) seguem uma ordem fixa: o que ficar
pronto antes do lançamento entra na 0.1.0, e o resto vai para a versão seguinte. As versões futuras
(P2) ficam registradas, sem data.

### Núcleo da 0.1.0 (P0)

- **Árvore.** `criarArvore(dados, opcoes)` monta a árvore a partir do JSON do app. Se o JSON tiver
  problemas, devolve todos de uma vez, cada um com o caminho onde está. `paraDados()` faz a volta
  sem perder nenhum campo. (ADRs 0002 e 0005)
- **Pessoas.** Adicionar, atualizar e remover, com o id que o app escolher. Só o id é obrigatório:
  nome, sexo, nascimento e falecimento são opcionais, e dá para registrar que alguém morreu sem
  saber quando. (ADRs 0003 e 0004)
- **Datas incertas.** Uma data pode ser exata (só o ano, ano e mês, ou a data completa), por volta
  de um ano, entre dois anos, antes de um ano ou depois de um ano. Comparar duas datas dá sim, não
  ou talvez, e o app ajusta a margem do "por volta de". (ADRs 0004 e 0006)
- **Filiação.** Ligar genitor e filho como filiação biológica, adotiva ou socioafetiva, com a data
  de início quando houver. Por padrão, os três tipos contam igual, e uma pessoa pode ter mais de
  dois genitores. (ADR 0004)
- **Uniões.** Casamento e união estável entre duas pessoas, com início e fim. A viuvez sai do
  falecimento do cônjuge e não fica gravada na união. (ADR 0004)
- **Consultas.** `pessoa`, `temPessoa`, `pessoas`, `genitores`, `filhos`, `conjuges`, `ancestrais`,
  `descendentes`, `descendeDe` e `grau`. (ADRs 0003 e 0008)
- **Parentesco.** `parentesco(de, para)` segue as filiações e diz o nome ("bisavó"), o grau contado
  pelo Código Civil (art. 1.594), o caminho e se a pessoa é parente pela lei: na linha reta,
  sempre; na colateral, até o 4º grau. Distingue irmão de meio-irmão, diz o lado e devolve
  `undefined` quando não há parentesco. Cobre as linhas 1 a 15 do gabarito em `docs/familia.md`.
  (ADR 0008)
- **Validação.** `validar()` devolve um relatório de erros e avisos e nunca bloqueia uma escrita.
  Vem com 4 regras: `genitor_nasce_antes_do_filho`, `falecimento_depois_do_nascimento`,
  `no_maximo_dois_genitores_biologicos` e `adocao_depois_do_nascimento`. O app liga, desliga ou
  muda a gravidade de cada uma e acrescenta as suas. (ADRs 0005 e 0006)
- **Extensão.** O app troca os nomes de parentesco (o padrão é `ptBR`), a linhagem (todas as
  filiações ou só as biológicas, para a árvore toda ou numa consulta), as regras e os formatos de
  exportação. (ADR 0006)
- **Exportação.** Além do JSON, um diagrama Mermaid da árvore, como texto, em `parentela/mermaid`.
  Outros formatos o app cria com `criarExportador`, preenchendo os ganchos `inicio`, `pessoa`,
  `familia` e `fim`. (ADR 0006)
- **Erros.** Uma escrita inválida lança `ErroParentela`, com um `code` estável (como `CICLO` ou
  `ID_DUPLICADO`), e não muda nada na árvore. (ADR 0005)
- **Pacote.** ESM, com os tipos do TypeScript e sem dependências em tempo de execução. Publicado
  no npm como `parentela` pelo GitHub Actions, com Trusted Publishing; também instala pelo GitHub
  ou pelo arquivo do `npm pack`. (ADR 0007)
  Junto com a lib vêm:

- dois exemplos que usam a lib instalada como pacote: um app de árvore da família e um pedigree de
  rebanho, que traz nomes, linhagem e uma regra próprios;
- o README, com instalação, um exemplo e os recursos;
- o guia em `docs/guia.md`, com conceitos, pontos de extensão, erros, escopo e a política de
  estabilidade;
- o `CONTRIBUTING.md`, com o ambiente de desenvolvimento, os módulos e o fluxo de PR;
- testes pela API pública, sobre a família de `docs/familia.md`.

### Próximos passos, nesta ordem (P1)

1. **Afinidade e cônjuges no `parentesco`.** O cônjuge, com "ex-" quando a união foi desfeita, e
   os afins do art. 1.595 do Código Civil, como sogro, genro, enteado, padrasto e cunhado. Na linha
   reta, a afinidade continua depois que a união acaba; na colateral, termina. Cobre as linhas 16 a
   20 do gabarito.
2. **Mais regras.** `uniao_termina_depois_de_comecar`, `intervalo_entre_geracoes` e o pacote
   opcional `regrasDoDireitoBrasileiro`, com `impedimento_de_casamento` (Código Civil, art. 1.521)
   e `diferenca_de_idade_na_adocao` (ECA, art. 42, § 3º).
3. **CLI.** `parentela check arquivo.json` valida um JSON no formato da lib e sai com código
   diferente de zero quando encontra erro.
4. **GEDCOM 5.5.1.** Exportar em `parentela/gedcom`, para abrir a árvore em programas de
   genealogia.
5. **CI dos consumidores.** Um job empacota a lib e roda o CLI e os exemplos com o pacote
   instalado.
6. **Referência da API,** gerada pelo TypeDoc.

### Versões futuras (P2)

- Importar GEDCOM, com um modo que tolera arquivos com erros.
- Eventos que avisam o app a cada mudança.
- A linhagem do ECA (art. 41), em que a adoção desliga o adotado da família biológica, menos para
  os impedimentos de casamento.
- `parentescos(de, para)`, com todos os parentescos entre duas pessoas, e não só o mais próximo.
- Busca por nome sem diferenciar acentos, e junção de pessoas duplicadas.
- Adapters de armazenamento, num subcaminho separado.
- Nomes em inglês e a versão 1.0.

### Fora do escopo

Isto fica sempre com o app:

- **Gravar e carregar a árvore.** O app escolhe onde guarda; a lib só converte de e para JSON.
  (ADR 0002)
- **Usuários, permissões, autoria e histórico de alterações.**
- **Telas e desenho interativo.** A lib entrega o Mermaid como texto.
- **Mensagens para o usuário final.** As da lib são para quem programa; o app monta as suas a
  partir do `code`. (ADR 0005)
- **Herança e conselho jurídico.** O grau e o "parente pela lei" seguem o Código Civil, mas a lib
  não calcula sucessões.
- **Fotos, histórias e outros dados do app.** Viajam em `extras`, que a lib guarda e devolve sem
  ler. (ADR 0004)

### Limites

- Node 22.13 ou mais novo, testado no 22 e no 24.
- Sem dependências e sem as APIs do Node, então deve rodar no navegador e no React Native. Só o
  Node é testado.
- Só ESM. Projetos em CommonJS também carregam a lib com `require()`, desde que ela continue sem
  `await` no topo dos módulos.
- Datas no calendário gregoriano.
- Feita para árvores de família, de centenas a poucos milhares de pessoas.

### Versão e estabilidade

A primeira versão é a 0.1.0. Os contratos dos ADRs 0002 a 0008 só mudam com um ADR novo, e a 1.0
sai quando o P1 estiver completo sem mudança de contrato.

## Consequências

- Uma funcionalidade que não está no P0 nem no P1 só entra com um ADR novo.
- Os tipos já preveem o que vem depois: a `Relacao` do ADR 0008 tem cônjuge e afinidade, e
  consultas e eventos novos são acréscimos. Crescer não quebra quem usa a lib.
- Quem usa a lib cuida de gravar a árvore, desenhar, escrever mensagens e controlar usuários. Ler
  GEDCOM e reagir a mudanças também fica com o app até o P2.
- O guia ganha a seção "Escopo e roadmap", com o resumo deste ADR e a política de estabilidade.
  Se outro documento do projeto disser outra coisa, vale este ADR.
