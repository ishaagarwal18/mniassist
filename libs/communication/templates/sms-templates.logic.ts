/** How many {#var#} placeholders a DLT body has: each one needs a variable name, in order. */
export function countDltVariables(content: string): number {
  return (content.match(/\{#var#\}/gi) ?? []).length;
}
