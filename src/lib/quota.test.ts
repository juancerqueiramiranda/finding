import { describe, expect, it } from "vitest";
import { testDb } from "@/test/db";
import { currentUsage, tryConsume } from "./quota";

describe("tryConsume", () => {
  it("respeita o limite do mês sem passar dele", async () => {
    const db = await testDb();
    expect(await tryConsume(db, 2, 3, "2026-12")).toBe(true);
    expect(await tryConsume(db, 2, 3, "2026-12")).toBe(false);
    expect(await currentUsage(db, "2026-12")).toBe(2);
    expect(await tryConsume(db, 1, 3, "2026-12")).toBe(true);
    expect(await currentUsage(db, "2026-12")).toBe(3);
  });
  it("pedido maior que o limite já na primeira vez é recusado", async () => {
    const db = await testDb();
    expect(await tryConsume(db, 5, 3, "2026-12")).toBe(false);
    expect(await currentUsage(db, "2026-12")).toBe(0);
  });
  it("cada mês tem a própria conta", async () => {
    const db = await testDb();
    await tryConsume(db, 3, 3, "2026-12");
    expect(await tryConsume(db, 1, 3, "2027-01")).toBe(true);
  });
});
