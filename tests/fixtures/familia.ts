// A família de teste do docs/familia.md, como o JSON que um app passaria para criarArvore.
// São 18 pessoas em 4 gerações, 20 filiações e 7 uniões, sem nenhum erro de validação.
// Os testes leem daqui; para um caso de erro, montem uma cópia alterada, sem mexer nesta.
import { idPessoa, idUniao } from "../../src/index.js";
import type { DadosDaArvore } from "../../src/index.js";

/** Os ids das 18 pessoas: nos testes, `p.lucas` em vez de `idPessoa("lucas")`. */
export const p = {
  // Geração 1
  jose: idPessoa("jose"),
  rosa: idPessoa("rosa"),
  antonio: idPessoa("antonio"),
  benedita: idPessoa("benedita"),
  // Geração 2
  francisca: idPessoa("francisca"),
  joao: idPessoa("joao"),
  pedro: idPessoa("pedro"),
  marta: idPessoa("marta"),
  helena: idPessoa("helena"),
  // Geração 3
  maria: idPessoa("maria"),
  tiago: idPessoa("tiago"),
  ana: idPessoa("ana"),
  semnome: idPessoa("semnome"),
  davi: idPessoa("davi"),
  carlos: idPessoa("carlos"),
  rafael: idPessoa("rafael"),
  // Geração 4
  lucas: idPessoa("lucas"),
  beatriz: idPessoa("beatriz"),
};

/**
 * Os ids das 7 uniões. O familia.md não dá ids às uniões; o padrão é o do ADR 0004, os dois ids
 * ligados por hífen. A chave fica em camelCase para os testes escreverem `u.joaoMarta`.
 */
export const u = {
  joseRosa: idUniao("jose-rosa"),
  antonioBenedita: idUniao("antonio-benedita"),
  pedroFrancisca: idUniao("pedro-francisca"),
  joaoMarta: idUniao("joao-marta"),
  joaoHelena: idUniao("joao-helena"),
  carlosMaria: idUniao("carlos-maria"),
  anaRafael: idUniao("ana-rafael"),
};

/**
 * A família inteira. O `as const` deixa tudo somente leitura, para nenhum teste alterar a fixture
 * sem querer; o `satisfies` confere que ela segue o contrato sem perder os tipos exatos.
 */
export const familia = {
  pessoas: [
    // Geração 1: bisavós
    {
      id: p.jose,
      nome: "José",
      sexo: "masculino",
      nascimento: { tipo: "em", ano: 1925 },
      falecimento: { data: { tipo: "em", ano: 1995 } },
    },
    { id: p.rosa, nome: "Rosa", sexo: "feminino", nascimento: { tipo: "por_volta_de", ano: 1930 } },
    {
      id: p.antonio,
      nome: "Antônio",
      sexo: "masculino",
      nascimento: { tipo: "em", ano: 1927 },
      falecimento: { data: { tipo: "em", ano: 2001 } },
    },
    { id: p.benedita, nome: "Benedita", sexo: "feminino", nascimento: { tipo: "em", ano: 1929 } },

    // Geração 2
    { id: p.francisca, nome: "Francisca", sexo: "feminino", nascimento: { tipo: "em", ano: 1952 } },
    { id: p.joao, nome: "João", sexo: "masculino", nascimento: { tipo: "em", ano: 1955 } },
    { id: p.pedro, nome: "Pedro", sexo: "masculino", nascimento: { tipo: "em", ano: 1950 } },
    { id: p.marta, nome: "Marta", sexo: "feminino", nascimento: { tipo: "em", ano: 1957 } },
    { id: p.helena, nome: "Helena", sexo: "feminino", nascimento: { tipo: "em", ano: 1962 } },

    // Geração 3
    { id: p.maria, nome: "Maria", sexo: "feminino", nascimento: { tipo: "em", ano: 1975 } },
    // O sexo do Tiago importa: a linha 13 do gabarito espera "irmão", e não "irmão ou irmã"
    { id: p.tiago, nome: "Tiago", sexo: "masculino", nascimento: { tipo: "em", ano: 1990 } },
    { id: p.ana, nome: "Ana", sexo: "feminino", nascimento: { tipo: "em", ano: 1980 } },
    // Sem nome, sexo nem nascimento: campo desconhecido é campo ausente (ADR 0004)
    { id: p.semnome },
    { id: p.davi, nome: "Davi", sexo: "masculino", nascimento: { tipo: "em", ano: 1992 } },
    { id: p.carlos, nome: "Carlos", sexo: "masculino", nascimento: { tipo: "em", ano: 1973 } },
    { id: p.rafael, nome: "Rafael", sexo: "masculino", nascimento: { tipo: "em", ano: 1978 } },

    // Geração 4
    { id: p.lucas, nome: "Lucas", sexo: "masculino", nascimento: { tipo: "em", ano: 2003 } },
    { id: p.beatriz, nome: "Beatriz", sexo: "feminino", nascimento: { tipo: "em", ano: 2008 } },
  ],

  // Dez filhos, cada um com dois genitores
  filiacoes: [
    { genitor: p.jose, filho: p.francisca, tipo: "biologica" },
    { genitor: p.rosa, filho: p.francisca, tipo: "biologica" },
    { genitor: p.jose, filho: p.joao, tipo: "biologica" },
    { genitor: p.rosa, filho: p.joao, tipo: "biologica" },
    { genitor: p.antonio, filho: p.pedro, tipo: "biologica" },
    { genitor: p.benedita, filho: p.pedro, tipo: "biologica" },
    { genitor: p.francisca, filho: p.maria, tipo: "biologica" },
    { genitor: p.pedro, filho: p.maria, tipo: "biologica" },
    // Tiago foi adotado pelo casal em 1992
    { genitor: p.francisca, filho: p.tiago, tipo: "adotiva", desde: { tipo: "em", ano: 1992 } },
    { genitor: p.pedro, filho: p.tiago, tipo: "adotiva", desde: { tipo: "em", ano: 1992 } },
    { genitor: p.joao, filho: p.ana, tipo: "biologica" },
    { genitor: p.marta, filho: p.ana, tipo: "biologica" },
    { genitor: p.joao, filho: p.semnome, tipo: "biologica" },
    { genitor: p.marta, filho: p.semnome, tipo: "biologica" },
    { genitor: p.joao, filho: p.davi, tipo: "biologica" },
    { genitor: p.helena, filho: p.davi, tipo: "biologica" },
    { genitor: p.maria, filho: p.lucas, tipo: "biologica" },
    { genitor: p.carlos, filho: p.lucas, tipo: "biologica" },
    { genitor: p.ana, filho: p.beatriz, tipo: "biologica" },
    { genitor: p.rafael, filho: p.beatriz, tipo: "biologica" },
  ],

  unioes: [
    // Sem fim: a viuvez de Rosa sai do falecimento de José (ADR 0004)
    {
      id: u.joseRosa,
      conjuges: [p.jose, p.rosa],
      tipo: "casamento",
      inicio: { tipo: "em", ano: 1950 },
    },
    {
      id: u.antonioBenedita,
      conjuges: [p.antonio, p.benedita],
      tipo: "casamento",
      inicio: { tipo: "em", ano: 1948 },
    },
    {
      id: u.pedroFrancisca,
      conjuges: [p.pedro, p.francisca],
      tipo: "casamento",
      inicio: { tipo: "em", ano: 1973 },
    },
    // Divórcio em 1988: a única união com fim
    {
      id: u.joaoMarta,
      conjuges: [p.joao, p.marta],
      tipo: "casamento",
      inicio: { tipo: "em", ano: 1978 },
      fim: { data: { tipo: "em", ano: 1988 } },
    },
    {
      id: u.joaoHelena,
      conjuges: [p.joao, p.helena],
      tipo: "casamento",
      inicio: { tipo: "em", ano: 1990 },
    },
    {
      id: u.carlosMaria,
      conjuges: [p.carlos, p.maria],
      tipo: "casamento",
      inicio: { tipo: "em", ano: 2000 },
    },
    {
      id: u.anaRafael,
      conjuges: [p.ana, p.rafael],
      tipo: "uniao_estavel",
      inicio: { tipo: "em", ano: 2005 },
    },
  ],
} as const satisfies DadosDaArvore;
