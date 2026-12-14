import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/cron", () => {
  it("sem o segredo certo responde 401", async () => {
    process.env.CRON_SECRET = "certo";
    expect((await GET(new Request("http://x/api/cron"))).status).toBe(401);
    expect(
      (await GET(new Request("http://x/api/cron", { headers: { authorization: "Bearer errado" } }))).status,
    ).toBe(401);
  });
  it("sem CRON_SECRET configurado nunca roda", async () => {
    delete process.env.CRON_SECRET;
    expect(
      (await GET(new Request("http://x/api/cron", { headers: { authorization: "Bearer undefined" } }))).status,
    ).toBe(401);
  });
});
