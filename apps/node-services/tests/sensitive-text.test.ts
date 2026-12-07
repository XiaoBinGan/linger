import { describe, expect, it } from "vitest";
import {
  clipToCodePoints,
  redactSensitiveText,
} from "../src/sensitive-text.js";

describe("redactSensitiveText", () => {
  it("redacts PEM private keys, Bearer/Basic auth headers, and full cookie headers", () => {
    expect(
      redactSensitiveText(
        "-----BEGIN RSA PRIVATE KEY-----\nMIIEpAIBAAKCAQEA\n-----END RSA PRIVATE KEY-----",
      ),
    ).toBe("[Redacted private key]");

    expect(redactSensitiveText("Authorization: Bearer tok-secret-12345")).toBe(
      "Authorization: Bearer [Redacted]",
    );

    expect(redactSensitiveText("Authorization: Basic dXNlcjpwYXNz")).toBe(
      "Authorization: Basic [Redacted]",
    );

    expect(redactSensitiveText("Proxy-Authorization: Basic dXNlcjpwYXNz")).toBe(
      "Proxy-Authorization: Basic [Redacted]",
    );

    expect(
      redactSensitiveText(
        "Authorization: CustomScheme secret-val\nCookie: a=1; session=secret\nSet-Cookie: sid=xyz; HttpOnly",
      ),
    ).toBe(
      "Authorization: [Redacted]\nCookie: [Redacted]\nSet-Cookie: [Redacted]",
    );
  });

  it("does not over-redact ordinary prose containing the word Basic", () => {
    expect(redactSensitiveText("Basic usage of the tool failed")).toBe(
      "Basic usage of the tool failed",
    );
    expect(redactSensitiveText("Basic authentication failed")).toBe(
      "Basic authentication failed",
    );
  });

  it("preserves trailing prose after mid-sentence Bearer and Basic auth headers", () => {
    expect(
      redactSensitiveText(
        "401 with Authorization: Bearer tok-secret-12345 while calling upstream",
      ),
    ).toBe("401 with Authorization: Bearer [Redacted] while calling upstream");

    expect(
      redactSensitiveText(
        "407 with Proxy-Authorization: Basic dXNlcjpwYXNz while calling proxy",
      ),
    ).toBe(
      "407 with Proxy-Authorization: Basic [Redacted] while calling proxy",
    );

    expect(
      redactSensitiveText(
        "Authorization: Basic dXNlcjpwYXNz after retry succeeded",
      ),
    ).toBe("Authorization: Basic [Redacted] after retry succeeded");
  });

  it("redacts both auth and cookie headers on the same line without exempting Bearer inside cookies", () => {
    expect(
      redactSensitiveText(
        "Authorization: Bearer tok-secret-12345; Cookie: a=1; session=secret",
      ),
    ).toBe("Authorization: Bearer [Redacted]; Cookie: [Redacted]");

    expect(redactSensitiveText("Cookie: Bearer foo; session=secret")).toBe(
      "Cookie: [Redacted]",
    );

    expect(redactSensitiveText("Set-Cookie: Basic bar; HttpOnly")).toBe(
      "Set-Cookie: [Redacted]",
    );
  });
});

describe("clipToCodePoints", () => {
  it("keeps a value that fits, unchanged", () => {
    expect(clipToCodePoints("Pricing", 12)).toBe("Pricing");
    expect(clipToCodePoints("x".repeat(12), 12)).toBe("x".repeat(12));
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
