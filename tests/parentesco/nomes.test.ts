import { describe, expect, it } from "vitest";

import { idPessoa, ptBR } from "../../src/index.js";
import type { Filiacao, Pessoa } from "../../src/index.js";
import { montarArvoreGeracional } from "../apoio/geracoes.js";
import { familia, p } from "../fixtures/familia.js";

describe("nomes configurados pelo app", () => {
  it("troca avó por vovó e delega os demais nomes ao ptBR", () => {
    const arvore = montarArvoreGeracional(familia, {
      nomes(relacao) {
        const nome = ptBR(relacao);
        return nome === "avó" ? "vovó" : nome;
      },
    });
    expect(arvore.parentesco(p.lucas, p.francisca)?.nome).toBe("vovó");
    expect(arvore.parentesco(p.lucas, p.rosa)?.nome).toBe("bisavó");
  });

  it("preserva o sexo outro, omite o lado desconhecido e distingue sexo ausente", () => {
    const pessoas = familia.pessoas.map((pessoa): Pessoa =>
      pessoa.id === p.davi || pessoa.id === p.joao ? { ...pessoa, sexo: "outro" } : pessoa,
    );
    const arvore = montarArvoreGeracional({ ...familia, pessoas });
    const davi = arvore.parentesco(p.ana, p.davi);
    expect(davi?.nome).toBe("meio-irmão ou meia-irmã");
    expect(davi?.relacao).toStrictEqual({
      tipo: "sangue",
      subida: 1,
      descida: 1,
      sexo: "outro",
      ligacao: "unilateral",
    });
    const semnome = arvore.parentesco(p.ana, p.semnome);
    expect(semnome?.nome).toBe("irmão ou irmã");
    expect(semnome?.relacao).not.toHaveProperty("sexo");
  });
});

// Dois ramos descendem de uma raiz comum. O número no id indica a distância até a raiz.
const raiz = idPessoa("raiz");
const pessoas: Pessoa[] = [{ id: raiz, sexo: "masculino" }];
const filiacoes: Filiacao[] = [];
for (const ramo of ["a", "b"]) {
  let genitor = raiz;
  for (let geracao = 1; geracao <= 12; geracao++) {
    const filho = idPessoa(ramo + String(geracao));
    pessoas.push({ id: filho, sexo: "masculino" });
    filiacoes.push({ genitor, filho, tipo: "biologica" });
    genitor = filho;
  }
}
const arvore = montarArvoreGeracional({ pessoas, filiacoes, unioes: [] });

it.each([
  ["a1", "raiz", "pai"],
  ["a2", "raiz", "avô"],
  ["a3", "raiz", "bisavô"],
  ["a4", "raiz", "trisavô"],
  ["a5", "raiz", "tetravô"],
  ["a6", "raiz", "ascendente de 6ª geração"],
  ["raiz", "a1", "filho"],
  ["raiz", "a2", "neto"],
  ["raiz", "a3", "bisneto"],
  ["raiz", "a4", "trineto"],
  ["raiz", "a5", "tetraneto"],
  ["raiz", "a6", "descendente de 6ª geração"],
  ["a1", "b2", "sobrinho"],
  ["a1", "b3", "sobrinho-neto"],
  ["a2", "b1", "tio"],
  ["a3", "b1", "tio-avô"],
  ["a2", "b2", "primo"],
  ["a3", "b3", "primo de segundo grau"],
  ["a4", "b4", "primo de terceiro grau"],
  ["a5", "b5", "primo de quarto grau"],
  ["a11", "b11", "primo de décimo grau"],
  ["a12", "b12", "primo de 11º grau"],
  ["a2", "b3", "parente colateral de 5º grau"],
  ["a3", "b4", "parente colateral de 7º grau"],
] as const)("nomeia o parentesco de %s até %s como %s", (de, para, esperado) => {
  expect(arvore.parentesco(idPessoa(de), idPessoa(para))?.nome).toBe(esperado);
});
