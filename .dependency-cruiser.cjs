// Direção das dependências entre as pastas de src/ (ADR 0007).
// Cada pasta só importa as da coluna "Pode importar" da tabela do ADR; importar dentro da
// própria pasta é sempre permitido. Uma pasta nova precisa de uma regra aqui.

/** Cria a regra de uma linha da tabela: `pasta` só pode importar `permitidas`. */
function soImporta(pasta, permitidas) {
  const liberadas = [pasta, ...permitidas].join("|");
  return {
    name: `${pasta}-so-importa-${permitidas.length > 0 ? permitidas.join("-") : "nada"}`,
    comment: `src/${pasta}/ só pode importar: ${permitidas.join(", ") || "nada de src/"} (ADR 0007).`,
    severity: "error",
    from: { path: `^src/${pasta}/` },
    to: { path: "^src/", pathNot: `^src/(${liberadas})/` },
  };
}

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "sem-ciclos",
      comment: "Nenhum módulo pode depender de si mesmo, nem por um caminho indireto.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    soImporta("erros", []),
    soImporta("datas", ["erros"]),
    soImporta("modelo", ["datas", "erros"]),
    soImporta("grafo", ["modelo", "datas", "erros"]),
    soImporta("parentesco", ["grafo", "modelo", "erros"]),
    soImporta("validacao", ["modelo", "datas", "erros"]),
    soImporta("arvore", ["erros", "datas", "modelo", "grafo", "parentesco", "validacao"]),
    soImporta("exportacao", ["modelo", "erros"]),
    soImporta("gedcom", ["exportacao", "modelo", "datas", "erros"]),
    soImporta("mermaid", ["exportacao", "modelo", "datas", "erros"]),
    {
      name: "fachada-sem-subcaminhos",
      comment: "src/index.ts reexporta o núcleo; gedcom e mermaid saem pelos próprios subcaminhos.",
      severity: "error",
      from: { path: "^src/index\\.ts$" },
      to: { path: "^src/(gedcom|mermaid)/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // Conta também os `import type`: o contrato de tipos segue a mesma direção.
    tsPreCompilationDeps: true,
    // Resolve os imports `./x.js` para os arquivos `.ts`, como o tsc.
    tsConfig: { fileName: "tsconfig.json" },
  },
};
