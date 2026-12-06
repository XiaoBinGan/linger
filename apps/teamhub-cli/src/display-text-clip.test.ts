import { describe, expect, it } from "vitest";

import { clipToCodePoints } from "./display-text.js";

describe("clipToCodePoints", () => {
  it("keeps a value that fits, unchanged", () => {
    expect(clipToCodePoints("Release notes", 20)).toBe("Release notes");
    expect(clipToCodePoints("x".repeat(20), 20)).toBe("x".repeat(20));
  });

  it("keeps the whole character a unit cut would have halved", () => {
    // 11 ASCII characters plus an emoji is 12 code points but 13 UTF-16 units,
    // so a unit cut at 12 stops inside the emoji.
    const clipped = clipToCodePoints(`${"a".repeat(11)}\u{1F600}tail`, 12);
    expect(clipped).toBe(`${"a".repeat(11)}\u{1F600}`);
    expect(clipped.length).toBe(13);
  });

  it("counts an astral value in code points", () => {
    const twelve = "\u{1F600}".repeat(12);
    expect(clipToCodePoints(twelve, 12)).toBe(twelve);
    expect([...clipToCodePoints(`${twelve}\u{1F600}`, 12)]).toHaveLength(12);
  });
});
