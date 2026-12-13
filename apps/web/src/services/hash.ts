/** Hash simple et stable d'une chaîne (choix déterministe d'une variante). */
export function stableHash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + (value.codePointAt(i) ?? 0)) >>> 0;
  return h;
}
