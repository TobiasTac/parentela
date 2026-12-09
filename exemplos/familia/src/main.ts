import { readFileSync, writeFileSync } from "node:fs";
import type { Arvore, IdPessoa } from "parentela";
import { criarArvore, ErroParentela, idPessoa } from "parentela";
import { exportarMermaid } from "parentela/mermaid";

// Roteiro da demonstração. Cada seção abaixo imprime um bloco da saída, com o mesmo título.
//
//   1. Parentesco de Lucas                     familia.json
//   2. Relatório da família correta            familia.json
//   3. Relatório com Maria nascida em 1950     familia-com-erro.json
//   4. Entrada mal formada                     familia-mal-formada.json
//   5. Escrita recusada (CICLO)                familia.json
//   6. Diagrama Mermaid                        familia.json → familia.mmd

const lucas = idPessoa("lucas");
const maria = idPessoa("maria");

function main(): void {
  console.log("Árvore da família — demonstração da Parentela");

  const familia = carregar("familia.json");

  secaoParentesco(familia);
  secaoRelatorio("Relatório da família correta", familia);
  secaoRelatorio("Relatório com Maria nascida em 1950", carregar("familia-com-erro.json"));
  secaoEntradaMalFormada();
  secaoEscritaRecusada(familia);
  secaoDiagrama(familia);
}

// ─── 1. Parentesco de Lucas ─────────────────────────────────────────────────────────────────
// Saída: "Rosa é bisavó de Lucas…", "Caminho: …", "Pessoa sem nome: …"

function secaoParentesco(arvore: Arvore): void {
  console.log("");
  for (const id of ["rosa", "joao", "beatriz"]) {
    const para = idPessoa(id);
    const parentesco = arvore.parentesco(lucas, para);
    if (parentesco === undefined) throw new Error("Parentesco do roteiro ausente: " + id);
    console.log(
      `${nome(arvore, para)} é ${parentesco.nome} de Lucas, grau ${String(parentesco.grau)}, ${parentesco.parenteNaLei ? "é" : "não é"} parente pela lei.`,
    );
    if (id === "rosa") {
      console.log(
        "Caminho: " + parentesco.caminho.map((pessoa) => nome(arvore, pessoa)).join(" → "),
      );
    }
  }

  const genitores = arvore.genitores(idPessoa("semnome")).map((pessoa) => pessoa.nome ?? pessoa.id);
  console.log("Pessoa sem nome: filho ou filha de " + genitores.join(" e ") + ".");
}

// 2 e 3. Relatórios de validação
// Saída: "Nenhum problema encontrado." ou "N erro(s), M aviso(s)." seguido dos problemas.

function secaoRelatorio(titulo: string, arvore: Arvore): void {
  console.log("\n" + titulo);
  const relatorio = arvore.validar();
  if (relatorio.length === 0) {
    console.log("Nenhum problema encontrado.");
    return;
  }
  const erros = relatorio.filter((p) => p.severidade === "erro").length;
  const avisos = relatorio.filter((p) => p.severidade === "aviso").length;
  console.log(`${String(erros)} erro(s), ${String(avisos)} aviso(s).`);
  for (const problema of relatorio) {
    console.log(`[${problema.severidade}] ${problema.regra}: ${problema.mensagem}`);
  }
}

// 4. Entrada mal formada
// Saída: "DADO_INVALIDO em …", "PESSOA_NAO_ENCONTRADA em …"
// criarArvore devolve os problemas como valor, sem lançar exceção.

function secaoEntradaMalFormada(): void {
  console.log("\nEntrada mal formada");
  const resultado = criarArvore(ler("familia-mal-formada.json"));
  if (resultado.ok) throw new Error("A entrada mal formada deveria ter sido recusada.");
  for (const problema of resultado.problemas) {
    console.log(`${problema.code} em ${problema.onde}: ${problema.mensagem}`);
  }
}

// 5. Escrita recusada
// Saída: "CICLO: lucas não pode ser genitor de maria…", "Caminho em detalhes: …"
// A escrita lança ErroParentela e a árvore fica como estava.

function secaoEscritaRecusada(arvore: Arvore): void {
  console.log("\nEscrita recusada: Lucas como genitor de Maria");
  try {
    arvore.adicionarFiliacao({ genitor: lucas, filho: maria, tipo: "biologica" });
    throw new Error("A filiação cíclica deveria ter sido recusada.");
  } catch (erro) {
    if (!(erro instanceof ErroParentela && erro.code === "CICLO")) throw erro;
    console.log(erro.code + ": " + erro.message);
    console.log("Caminho em detalhes: " + (erro.detalhes?.caminho ?? []).join(" → "));
  }
}

// 6. Diagrama Mermaid
// Saída: "O programa continuou após o CICLO. Diagrama salvo em …"

function secaoDiagrama(arvore: Arvore): void {
  const destino = new URL("../familia.mmd", import.meta.url);
  writeFileSync(destino, exportarMermaid(arvore), "utf8");
  console.log(
    "\nO programa continuou após o CICLO. Diagrama salvo em exemplos/familia/familia.mmd.",
  );
}

// Utilitários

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

main();
