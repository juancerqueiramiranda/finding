import { describe, expect, it } from "vitest";
import { safeEqual } from "./safe-equal";

describe("safeEqual", () => {
  it("compara textos", () => {
    expect(safeEqual("abc123", "abc123")).toBe(true);
    expect(safeEqual("abc12", "abc123")).toBe(false);
    expect(safeEqual("", "")).toBe(false);
    expect(safeEqual("x", undefined)).toBe(false);
  });
});
