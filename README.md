# Parentela

[![CI](https://github.com/TobiasTac/parentela/actions/workflows/ci.yml/badge.svg)](https://github.com/TobiasTac/parentela/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/parentela)](https://www.npmjs.com/package/parentela)
[![licença](https://img.shields.io/npm/l/parentela)](LICENSE)
[![tipos](https://img.shields.io/npm/types/parentela)](https://www.npmjs.com/package/parentela)

A Parentela guarda uma árvore genealógica em memória e responde quem é parente de quem, em que grau e por qual caminho, com a contagem do Código Civil.
Aceita adoção, multiparentalidade e datas incertas, e também serve a outros domínios, como pedigree de rebanho.

## Instalação

```bash
npm install parentela
```

Requer Node 22.13 ou mais novo. O pacote é ESM, traz os tipos TypeScript e não tem dependências.

## Exemplo

```js
import { criarArvore, idPessoa } from "parentela";

const rosa = idPessoa("rosa"),
  maria = idPessoa("maria"),
  lucas = idPessoa("lucas");

const resultado = criarArvore({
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
});
if (!resultado.ok) throw new Error(JSON.stringify(resultado.problemas));

// Direção: “para é o quê de de”. Rosa é o quê de Lucas?
console.log(resultado.valor.parentesco(lucas, rosa));
```

Saída:

```js
{
  nome: "avó",
  relacao: { tipo: "sangue", subida: 2, descida: 0, sexo: "feminino", lado: "materno" },
  grau: 2,
  parenteNaLei: true,
  caminho: ["lucas", "maria", "rosa"],
}
```

## Recursos

- **Parentesco** com nome, grau contado pelo Código Civil (art. 1.594), lado e caminho.
- **Filiação** biológica, adotiva ou socioafetiva, com mais de dois genitores quando preciso.
- **Datas incertas**: exata, por volta de, entre, antes de e depois de, comparadas com sim, não ou talvez.
- **Validação** que gera relatório sem bloquear escritas, com regras configuráveis e regras do app.
- **Personalização** de nomes, linhagem e exportadores, para usar a lib em outros domínios.
- **Exportação** para JSON sem perdas e para diagrama Mermaid, em `parentela/mermaid`.

## Documentação

- [Guia](https://github.com/TobiasTac/parentela/blob/main/docs/guia.md): conceitos, personalizações, erros, exemplos e roadmap.
- [Decisões de arquitetura](https://github.com/TobiasTac/parentela/tree/main/docs/adr): os contratos da API.
- [Como contribuir](https://github.com/TobiasTac/parentela/blob/main/CONTRIBUTING.md): ambiente, módulos e fluxo de PR.

## Licença

[MIT](https://github.com/TobiasTac/parentela/blob/main/LICENSE)
