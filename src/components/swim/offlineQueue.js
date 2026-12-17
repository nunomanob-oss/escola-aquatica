// Fila de escrita offline para fichas de treino (WorkoutSheet) e sumários (ClassSummary).
// Sem rede, as operações ficam guardadas no dispositivo e são enviadas quando a ligação volta.
import { entities } from "@/lib/entities";
import { authClient } from "@/lib/auth-client";
import { isNetworkError, isOffline, readCache, writeCache } from "./offlineCache";

const QUEUE_KEY = "swim_pending_writes";
const FAILED_KEY = "swim_failed_writes";
const OWNER_KEY = "swim_queue_owner";
export const SYNC_EVENT = "swim:synced";
// Sessão expirada com operações por enviar: a app pede para voltar a entrar.
export const AUTH_REQUIRED_EVENT = "swim:auth-required";
// A lista de operações recusadas mudou (para o aviso no ecrã).
export const FAILED_EVENT = "swim:failed-changed";

// Mensagens do servidor (src/server/access.ts) que querem dizer "sessão inválida".
const AUTH_MESSAGE = /não autenticado|conta pendente de aprovação/i;

// "network": tentar mais tarde; "auth": guardar e pedir login; "rejected": o servidor recusou.
export function classifyError(error) {
  if (error && (error.status === 401 || error.status === 403)) return "auth";
  if (error && AUTH_MESSAGE.test(String(error.message || ""))) return "auth";
  if (isNetworkError(error)) return "network";
  return "rejected";
}

// Quem está com sessão neste dispositivo: as operações ficam marcadas com o dono,
// para nunca serem enviadas em nome de outra conta.
export function setQueueOwner(userId) {
  writeCache(OWNER_KEY, userId || null);
}
const currentOwner = () => readCache(OWNER_KEY, null);
const belongsTo = (entry, userId) => !entry.owner || entry.owner === userId;

export function failedWrites() {
  return readCache(FAILED_KEY, []);
}

function writeFailed(list) {
  writeCache(FAILED_KEY, list);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FAILED_EVENT));
}

// Volta a pôr na fila as operações recusadas (ex.: depois de corrigir permissões).
export function retryFailed() {
  const failed = failedWrites();
  writeQueue([...readQueue(), ...failed.map(({ error, ...entry }) => entry)]);
  writeFailed([]);
}

export function discardFailed() {
  writeFailed([]);
}

const readQueue = () => readCache(QUEUE_KEY, []);
const writeQueue = (queue) => writeCache(QUEUE_KEY, queue);
const isLocalId = (id) => typeof id === "string" && id.startsWith("local-");
const newLocalId = () => `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function pendingCount() {
  return readQueue().length;
}

function enqueue(entry) {
  writeQueue([...readQueue(), { ...entry, owner: currentOwner(), qid: newLocalId(), ts: Date.now() }]);
}

async function appendSummaryRemote({ date, level_id, exercise_id }) {
  // Só o sumário do próprio professor: os de outros colegas não podem ser alterados.
  const session = await authClient.getSession().catch(() => null);
  const me = session?.data?.user?.id;
  const res = await entities.ClassSummary.filter({ date, level_id }, { limit: 50 });
  const current = (Array.isArray(res) ? res : res.items || []).find((s) => me && s.created_by_id === me);
  if (current) {
    const ids = new Set(current.exercise_ids || []);
    ids.add(exercise_id);
    return entities.ClassSummary.update(current.id, { exercise_ids: [...ids] });
  }
  return entities.ClassSummary.create({
    date,
    level_id,
    exercise_ids: [exercise_id],
    notes: "",
  });
}

function runEntry(entry) {
  const entity = entities[entry.entity];
  if (entry.op === "create") return entity.create(entry.data);
  if (entry.op === "update") return entity.update(entry.id, entry.data);
  if (entry.op === "delete") return entity.delete(entry.id);
  if (entry.op === "appendSummary") return appendSummaryRemote(entry.data);
  return Promise.resolve();
}

let flushing = null;

// Envia por ordem as operações do utilizador com sessão. Para ao primeiro erro de rede ou
// de sessão (a operação fica na fila); recusas do servidor passam para as falhadas.
export function flushQueue(userId = currentOwner()) {
  if (flushing) return flushing;
  flushing = (async () => {
    let sent = 0;
    while (!isOffline()) {
      const entry = readQueue().find((item) => belongsTo(item, userId));
      if (!entry) break;
      try {
        await runEntry(entry);
        sent += 1;
      } catch (error) {
        const kind = classifyError(error);
        if (kind === "auth") window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT));
        if (kind !== "rejected") break;
        writeFailed([...failedWrites(), { ...entry, error: error.message }]);
      }
      writeQueue(readQueue().filter((item) => item.qid !== entry.qid));
    }
    if (sent > 0) window.dispatchEvent(new Event(SYNC_EVENT));
    return sent;
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

// Tenta a rede; se não houver ligação (ou ainda houver fila por enviar), guarda na fila.
async function runOrQueue(entry, remote) {
  const mine = () => readQueue().filter((item) => belongsTo(item, currentOwner()));
  if (mine().length > 0) await flushQueue();
  if (!isOffline() && mine().length === 0) {
    try {
      return { record: await remote(), queued: false };
    } catch (error) {
      const kind = classifyError(error);
      if (kind === "rejected") throw error;
      // Sessão expirada: guarda a alteração e pede para voltar a entrar, em vez de a perder.
      if (kind === "auth") window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT));
    }
  }
  enqueue(entry);
  return { record: null, queued: true };
}

// Cria ou atualiza um registo. Devolve { record, queued }.
export async function saveRecord(entityName, id, data) {
  if (isLocalId(id)) {
    // Registo ainda não enviado: atualiza a criação pendente em vez de criar outra operação.
    writeQueue(
      readQueue().map((item) =>
        item.entity === entityName && item.op === "create" && item.id === id
          ? { ...item, data: { ...item.data, ...data } }
          : item
      )
    );
    return { record: { id, ...data }, queued: true };
  }

  const entity = entities[entityName];
  if (id) {
    const result = await runOrQueue({ entity: entityName, op: "update", id, data }, () =>
      entity.update(id, data)
    );
    return { record: result.record || { id, ...data }, queued: result.queued };
  }

  const localId = newLocalId();
  const result = await runOrQueue({ entity: entityName, op: "create", id: localId, data }, () =>
    entity.create(data)
  );
  return { record: result.record || { id: localId, ...data }, queued: result.queued };
}

export async function removeRecord(entityName, id) {
  if (isLocalId(id)) {
    writeQueue(readQueue().filter((item) => !(item.entity === entityName && item.id === id)));
    return { queued: true };
  }
  const entity = entities[entityName];
  return runOrQueue({ entity: entityName, op: "delete", id }, () => entity.delete(id));
}

// Junta um exercício ao sumário da turma nessa data (cria o sumário se ainda não existir).
export function appendToSummary(data) {
  return runOrQueue({ entity: "ClassSummary", op: "appendSummary", data }, () =>
    appendSummaryRemote(data)
  );
}

// Aplica à lista vinda da rede/cache as operações que ainda estão na fila.
export function applyPending(entityName, records) {
  let result = [...records];
  readQueue()
    .filter((item) => item.entity === entityName)
    .forEach((item) => {
      if (item.op === "create") result = [...result, { id: item.id, ...item.data }];
      if (item.op === "update")
        result = result.map((r) => (r.id === item.id ? { ...r, ...item.data } : r));
      if (item.op === "delete") result = result.filter((r) => r.id !== item.id);
    });
  return result;
}
