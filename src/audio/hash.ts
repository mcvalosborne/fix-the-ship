// Small stable hash (FNV-1a) of what a recording says and who says it. Used to spot
// recordings that no longer match their line after the text is edited.
export function lineHash(speaker: string, text: string): string {
  let h = 0x811c9dc5;
  for (const ch of `${speaker}\u0000${text}`) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
