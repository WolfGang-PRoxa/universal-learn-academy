// Imports `?script` : script de page écrit en TypeScript, compilé en JavaScript à la
// construction (scripts/script-plugin.ts) et donné sous forme de texte.

declare module '*?script' {
  const code: string;
  export default code;
}
