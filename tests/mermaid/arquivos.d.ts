// O Vitest (Vite) lê um arquivo como texto com `?raw`. Os testes não têm os tipos do Node, então
// o arquivo de referência do diagrama entra assim, e não por `node:fs`.
declare module "*.mmd?raw" {
  const texto: string;
  export default texto;
}
