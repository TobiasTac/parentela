import { readFileSync, writeFileSync } from "node:fs";
import { criarArvore, ErroParentela, idPessoa } from "parentela";
import type { Arvore, IdPessoa } from "parentela";
import { exportarMermaid } from "parentela/mermaid";

function ler(arquivo: string): unknown {
  return JSON.parse(readFileSync(new URL("../" + arquivo, import.meta.url), "utf8"));
}

function carregar(arquivo: string): Arvore {
  const resultado = criarArvore(ler(arquivo));
  if (!resultado.ok) {
    throw new Error(
      resultado.problemas.map((p) => `${p.code} em ${p.onde}: ${p.mensagem}`).join("\n"),
    );
  }
  return resultado.valor;
}

function nome(arvore: Arvore, id: IdPessoa): string {
  return arvore.pessoa(id)?.nome ?? id;
}

function mostrarRelatorio(titulo: string, arvore: Arvore): void {
  console.log("\n" + titulo);
  const relatorio = arvore.validar();
  if (relatorio.length === 0) {
    console.log("Nenhum problema encontrado.");
    return;
  }
  console.log(
    `${String(relatorio.filter((p) => p.severidade === "erro").length)} erro(s), ${String(relatorio.filter((p) => p.severidade === "aviso").length)} aviso(s).`,
  );
  for (const problema of relatorio) {
    console.log(`[${problema.severidade}] ${problema.regra}: ${problema.mensagem}`);
  }
}

const arvore = carregar("familia.json");
const lucas = idPessoa("lucas");
const maria = idPessoa("maria");
console.log("Árvore da família — demonstração da Parentela\n");
for (const id of ["rosa", "joao", "beatriz"]) {
  const para = idPessoa(id);
  const parentesco = arvore.parentesco(lucas, para);
  if (parentesco === undefined) throw new Error("Parentesco do roteiro ausente: " + id);
  console.log(
    `${nome(arvore, para)} é ${parentesco.nome} de Lucas, grau ${String(parentesco.grau)}, ${parentesco.parenteNaLei ? "é" : "não é"} parente pela lei.`,
  );
  if (id === "rosa") {
    console.log("Caminho: " + parentesco.caminho.map((pessoa) => nome(arvore, pessoa)).join(" → "));
  }
}
const genitores = arvore.genitores(idPessoa("semnome")).map((pessoa) => pessoa.nome ?? pessoa.id);
console.log("Pessoa sem nome: filho ou filha de " + genitores.join(" e ") + ".");

mostrarRelatorio("Relatório da família correta", arvore);
mostrarRelatorio("Relatório com Maria nascida em 1950", carregar("familia-com-erro.json"));

console.log("\nEntrada mal formada");
const malFormada = criarArvore(ler("familia-mal-formada.json"));
if (malFormada.ok) throw new Error("A entrada mal formada deveria ter sido recusada.");
for (const problema of malFormada.problemas) {
  console.log(`${problema.code} em ${problema.onde}: ${problema.mensagem}`);
}

console.log("\nEscrita recusada: Lucas como genitor de Maria");
try {
  arvore.adicionarFiliacao({ genitor: lucas, filho: maria, tipo: "biologica" });
  throw new Error("A filiação cíclica deveria ter sido recusada.");
} catch (erro) {
  if (!(erro instanceof ErroParentela && erro.code === "CICLO")) throw erro;
  console.log(erro.code + ": " + erro.message);
  console.log("Caminho em detalhes: " + (erro.detalhes?.caminho ?? []).join(" → "));
}

const destino = new URL("../familia.mmd", import.meta.url);
writeFileSync(destino, exportarMermaid(arvore), "utf8");
console.log("\nO programa continuou após o CICLO. Diagrama salvo em exemplos/familia/familia.mmd.");
