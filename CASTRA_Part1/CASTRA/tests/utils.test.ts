import { describe, it, expect } from "vitest";
import { normalizeOutput, slugify, getPeriodKey, formatMoney } from "@/lib/utils";
import { hashToken, generateOpaqueToken } from "@/lib/auth";

describe("CASTRA Core Utilities & Security Helpers", () => {
  it("normalizes trailing spaces and CRLF line endings consistently", () => {
    expect(normalizeOutput("hello   \r\nworld\t\r\n\n")).toBe("hello\nworld");
  });

  it("generates clean URL slugs", () => {
    expect(slugify("CASTRA Winter Cup #1!")).toBe("castra-winter-cup-1");
  });

  it("produces deterministic period keys", () => {
    const d = new Date("2026-12-23T07:00:00Z");
    expect(getPeriodKey("DAILY", d)).toBe("2026-12-23");
    expect(getPeriodKey("MONTHLY", d)).toBe("2026-12");
    expect(getPeriodKey("WEEKLY", d)).toMatch(/^2026-W\d{2}$/);
  });

  it("formats virtual currency amounts", () => {
    expect(formatMoney(1250)).toBe("$1,250");
  });

  it("hashes opaque session tokens deterministically and uniquely", () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1).not.toBe(t2);
    expect(hashToken(t1)).toBe(hashToken(t1));
    expect(hashToken(t1)).not.toBe(hashToken(t2));
    expect(hashToken(t1)).toMatch(/^[a-f0-9]{64}$/);
  });
});
