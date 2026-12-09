/**
 * The longest prefix within `max` code points: a cut counted in UTF-16 units can
 * land inside an astral character and keep half of one, which reaches the log as
 * a broken glyph.
 */
export function clipToCodePoints(value: string, max: number): string {
  const characters = [...value];
  return characters.length <= max ? value : characters.slice(0, max).join("");
}

/** The longest suffix within `max` code points, the tail counterpart. */
export function tailToCodePoints(value: string, max: number): string {
  const characters = [...value];
  return characters.length <= max
    ? value
    : characters.slice(characters.length - max).join("");
}
