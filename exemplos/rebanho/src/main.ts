import { readFileSync } from "node:fs";
import { criarArvore, idPessoa, ptBR, soBiologicas } from "parentela";
import type {
  Achado,
  Arvore,
  ArvoreSoLeitura,
  IdPessoa,
  NomesDeParentesco,
  OpcoesDaArvore,
  RegraDeValidacao,
} from "parentela";

// Roteiro do exemplo: a mesma biblioteca, adaptada a um rebanho sem mudar o código dela.
//
//   A. Extensões que este sistema injeta pela configuração (OpcoesDaArvore)
//        A.1 nomesDeCriacao   troca os nomes de parentesco      → aparece na seção 1
//        A.2 consanguinidade  regra de validação própria        → aparece na seção 2
//
//   Saída no terminal (todas com rebanho.json):
//     1. Parentesco no rebanho
//     2. Relatório de validação

const grauMaximo = 2;

function main(): void {
  // As extensões A.1 e A.2 entram aqui, pelo objeto de opções.
  const opcoes: OpcoesDaArvore = {
    nomes: nomesDeCriacao,
    linhagem: soBiologicas,
    regras: [consanguinidade({ grauMaximo })],
    toleranciaPorVoltaDe: 1,
  };
  const resultado = criarArvore(ler("rebanho.json"), opcoes);
  if (!resultado.ok) {
    for (const problema of resultado.problemas) console.error(problema.onde, problema.mensagem);
    process.exitCode = 1;
    return;
  }
  const rebanho = resultado.valor;

  console.log("Pedigree do rebanho — exemplo de reuso da Parentela");
  secaoParentesco(rebanho);
  secaoRelatorio(rebanho);
}

// ─── A.1 Extensão: nomes de parentesco do criador ──────────────────────────────────────────
// Troca "pai", "mãe" e "filho" pelos termos de criação; o resto delega ao ptBR da biblioteca.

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

// ─── A.2 Extensão: regra de validação de consanguinidade ────────────────────────────────────
// Acusa cria cujos pais biológicos são parentes até grauMaximo.

function consanguinidade(config: { readonly grauMaximo: number }): RegraDeValidacao {
  return {
    id: "consanguinidade",
    severidadePadrao: "erro",
    verificar(arvore) {
      const achados: Achado[] = [];
      for (const cria of arvore.pessoas()) {
        const [a, b] = arvore.genitores(cria.id, { linhagem: soBiologicas });
        if (a === undefined || b === undefined) continue;
        const grau = arvore.grau(a.id, b.id, { linhagem: soBiologicas });
        if (grau !== undefined && grau <= config.grauMaximo) {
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

// ─── 1. Parentesco no rebanho ───────────────────────────────────────────────────────────────
// Saída: "Brisa (brinco 1042) é vaca mãe de Dourado…", "…touro pai…", "…cria…", "…avó…"
// Os três primeiros nomes vêm de nomesDeCriacao (A.1); "avó" vem do ptBR.

function secaoParentesco(arvore: Arvore): void {
  console.log("");
  const pares = [
    ["dourado", "brisa"],
    ["vento", "dourado"],
    ["dourado", "vento"],
    ["vento", "brisa"],
  ] as const;
  for (const [de, para] of pares) {
    const origem = idPessoa(de);
    const destino = idPessoa(para);
    const parentesco = arvore.parentesco(origem, destino);
    console.log(
      `${animal(arvore, destino)} é ${parentesco?.nome ?? "sem parentesco"} de ${animal(arvore, origem)}.`,
    );
  }
}

// ─── 2. Relatório de validação ──────────────────────────────────────────────────────────────
// Saída: "[erro] consanguinidade: Lua (brinco 1090) tem pais parentes em 2º grau…"
// O achado vem da regra consanguinidade (A.2), rodando junto com as regras da biblioteca.

function secaoRelatorio(arvore: Arvore): void {
  console.log(`\nRelatório de validação (consanguinidade até grau ${String(grauMaximo)})`);
  const relatorio = arvore.validar();
  if (relatorio.length === 0) console.log("Nenhum problema encontrado.");
  for (const problema of relatorio) {
    console.log(`[${problema.severidade}] ${problema.regra}: ${problema.mensagem}`);
  }
}

// ─── Utilitários ────────────────────────────────────────────────────────────────────────────

function ler(arquivo: string): unknown {
  return JSON.parse(readFileSync(new URL("../" + arquivo, import.meta.url), "utf8"));
}

function animal(arvore: ArvoreSoLeitura, id: IdPessoa): string {
  const pessoa = arvore.pessoa(id);
  return `${pessoa?.nome ?? id} (brinco ${String(pessoa?.extras?.brinco ?? "?")})`;
}

main();
