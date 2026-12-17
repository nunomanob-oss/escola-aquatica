import { describe, expect, it, vi } from "vitest";

const entityList = vi.fn();
vi.mock("@/server/entities", () => ({ entityList: (a) => entityList(a), entityWrite: vi.fn() }));

const { entities } = await import("@/lib/entities");
const { fetchAll } = await import("@/components/swim/offlineCache");

describe("listas sem corte nos 500 (M6)", () => {
  it("lê todas as páginas, sempre com a mesma ordenação", async () => {
    const all = Array.from({ length: 1203 }, (_, i) => ({ id: `e${i}` }));
    entityList.mockImplementation(async ({ data }) => all.slice(data.offset, data.offset + data.limit));
    const rows = await fetchAll(entities.Exercise, {}, "order_index");
    expect(rows).toHaveLength(1203);
    expect(entityList).toHaveBeenCalledTimes(3);
    for (const [call] of entityList.mock.calls) expect(call.data.sort).toBe("order_index");
    expect(entityList.mock.calls.map(([c]) => c.data.offset)).toEqual([0, 500, 1000]);
  });
});
