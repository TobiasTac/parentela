import { readFileSync } from "node:fs";
import { criarArvore, idPessoa, ptBR, soBiologicas } from "parentela";
import type {
  Achado,
  ArvoreSoLeitura,
  IdPessoa,
  NomesDeParentesco,
  OpcoesDaArvore,
  RegraDeValidacao,
} from "parentela";

const nomesDeCriacao: NomesDeParentesco = (relacao) => {
  if (relacao.tipo === "sangue") {
    if (relacao.subida === 1 && relacao.descida === 0) {
      if (relacao.sexo === "masculino") return "touro pai";
      if (relacao.sexo === "feminino") return "vaca mãe";
    }
    if (relacao.subida === 0 && relacao.descida === 1) return "cria";
  }
  return ptBR(relacao);
};

function animal(arvore: ArvoreSoLeitura, id: IdPessoa): string {
  const pessoa = arvore.pessoa(id);
  return `${pessoa?.nome ?? id} (brinco ${String(pessoa?.extras?.brinco ?? "?")})`;
}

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
            mensagem: `${animal(arvore, cria.id)} tem pais parentes em ${String(grau)}º grau: ${animal(arvore, a.id)} e ${animal(arvore, b.id)}.`,
            pessoas: [cria.id, a.id, b.id],
          });
        }
      }
      return achados;
    },
  };
}

const dados: unknown = JSON.parse(
  readFileSync(new URL("../rebanho.json", import.meta.url), "utf8"),
);
const grauMaximo = 2;
const opcoes: OpcoesDaArvore = {
  nomes: nomesDeCriacao,
  linhagem: soBiologicas,
  regras: [consanguinidade({ grauMaximo })],
  toleranciaPorVoltaDe: 1,
};
const resultado = criarArvore(dados, opcoes);
if (!resultado.ok) {
  for (const problema of resultado.problemas) console.error(problema.onde, problema.mensagem);
  process.exitCode = 1;
} else {
  const arvore = resultado.valor;
  console.log("Pedigree do rebanho — exemplo de reuso da Parentela\n");
  for (const [de, para] of [
    ["dourado", "brisa"],
    ["vento", "dourado"],
    ["dourado", "vento"],
    ["vento", "brisa"],
  ] as const) {
    const origem = idPessoa(de);
    const destino = idPessoa(para);
    const parentesco = arvore.parentesco(origem, destino);
    console.log(
      `${animal(arvore, destino)} é ${parentesco?.nome ?? "sem parentesco"} de ${animal(arvore, origem)}.`,
    );
  }
  console.log(`\nRelatório de validação (consanguinidade até grau ${String(grauMaximo)})`);
  const relatorio = arvore.validar();
  if (relatorio.length === 0) console.log("Nenhum problema encontrado.");
  for (const problema of relatorio) {
    console.log(`[${problema.severidade}] ${problema.regra}: ${problema.mensagem}`);
  }
}
