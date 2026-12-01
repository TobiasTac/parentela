// ESLint com as regras do typescript-eslint que consultam os tipos:
// pegam promessas esquecidas, comparações impossíveis, `any` vazando etc.
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", "coverage", "exemplos/**"]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Identificadores sem acento e sem ç (ADR 0003): `arvore`, não `árvore`
    rules: {
      "id-match": ["error", "^[A-Za-z0-9_$]*$", { properties: true }],
    },
  },
  {
    // Arquivos .js e .cjs (como este) não passam pelo TypeScript
    files: ["**/*.js", "**/*.cjs"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // Configurações em CommonJS, como a do dependency-cruiser
    files: ["**/*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      globals: { module: "writable", require: "readonly" },
    },
  },
]);
