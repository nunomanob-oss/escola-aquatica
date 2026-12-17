import { beforeEach, describe, expect, it, vi } from "vitest";

// Ambiente mínimo do browser: localStorage, navigator e window.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
};
globalThis.window = new EventTarget();
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });

const create = vi.fn();
vi.mock("@/lib/entities", () => ({
  entities: { WorkoutSheet: { create: (...a) => create(...a), update: vi.fn(), delete: vi.fn() } },
}));
vi.mock("@/lib/auth-client", () => ({ authClient: { getSession: vi.fn() } }));

const q = await import("@/components/swim/offlineQueue");

const read = (k) => JSON.parse(localStorage.getItem(k) || "null");

beforeEach(() => {
  store.clear();
  create.mockReset();
  navigator.onLine = true;
});

async function queueOneOffline(owner = "u1") {
  q.setQueueOwner(owner);
  navigator.onLine = false;
  const res = await q.saveRecord("WorkoutSheet", null, { title: "Ficha" });
  navigator.onLine = true;
  return res;
}

describe("fila offline (A3)", () => {
  it("sem rede, a ficha fica na fila com o dono", async () => {
    const res = await queueOneOffline("u1");
    expect(res.queued).toBe(true);
    expect(q.pendingCount()).toBe(1);
    expect(read("swim_pending_writes")[0].owner).toBe("u1");
  });

  it("sessão expirada: a ficha não se perde nem vai para as falhadas", async () => {
    await queueOneOffline("u1");
    create.mockRejectedValue(new Error("Não autenticado"));
    const seen = vi.fn();
    window.addEventListener(q.AUTH_REQUIRED_EVENT, seen);
    await q.flushQueue("u1");
    expect(q.pendingCount()).toBe(1);
    expect(q.failedWrites()).toEqual([]);
    expect(seen).toHaveBeenCalled();
  });

  it("depois de voltar a entrar, a ficha é enviada", async () => {
    await queueOneOffline("u1");
    create.mockResolvedValue({ id: "s1" });
    expect(await q.flushQueue("u1")).toBe(1);
    expect(q.pendingCount()).toBe(0);
  });

  it("outra conta no mesmo dispositivo não envia as fichas do colega", async () => {
    await queueOneOffline("u1");
    create.mockResolvedValue({ id: "s1" });
    expect(await q.flushQueue("u2")).toBe(0);
    expect(create).not.toHaveBeenCalled();
    expect(q.pendingCount()).toBe(1);
  });

  it("recusa do servidor vai para as falhadas e pode ser reenviada ou descartada", async () => {
    await queueOneOffline("u1");
    create.mockRejectedValueOnce(new Error("Só podes alterar ou apagar as fichas que criaste."));
    await q.flushQueue("u1");
    expect(q.pendingCount()).toBe(0);
    expect(q.failedWrites()).toHaveLength(1);

    q.retryFailed();
    expect(q.failedWrites()).toHaveLength(0);
    expect(q.pendingCount()).toBe(1);

    create.mockRejectedValueOnce(new Error("Registo não encontrado"));
    await q.flushQueue("u1");
    q.discardFailed();
    expect(q.failedWrites()).toEqual([]);
  });
});

describe("classificação de erros", () => {
  it("distingue rede, sessão e recusa", () => {
    expect(q.classifyError(new TypeError("Failed to fetch"))).toBe("network");
    expect(q.classifyError(new Error("Não autenticado"))).toBe("auth");
    expect(q.classifyError(new Error("Conta pendente de aprovação"))).toBe("auth");
    expect(q.classifyError({ status: 401, message: "x" })).toBe("auth");
    expect(q.classifyError(new Error("Registo não encontrado"))).toBe("rejected");
  });
});
