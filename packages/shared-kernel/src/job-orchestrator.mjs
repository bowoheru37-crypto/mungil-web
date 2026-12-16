import { createEventBus } from './event-bus.mjs';
import { createJobEvent } from './contracts.mjs';
import { createJobRecord, transitionJob } from './job-state.mjs';

const MAX_ID_LENGTH = 128;
const DEFAULT_ERROR_MESSAGE = 'Job failed';

function assertLimit(name, value, { min = 1, max = 10_000 } = {}) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer between ${min} and ${max}`);
  }
}

function normalizePublicError(error) {
  let candidateCode = 'JOB_FAILED';
  let candidateMessage = DEFAULT_ERROR_MESSAGE;
  try {
    if (typeof error?.code === 'string') candidateCode = error.code;
    if (typeof error?.publicMessage === 'string') candidateMessage = error.publicMessage;
  } catch { /* hostile error objects cannot interrupt job finalization */ }
  const code = /^[A-Z][A-Z0-9_:-]{0,63}$/.test(candidateCode) ? candidateCode : 'JOB_FAILED';
  return { code, message: candidateMessage.trim().slice(0, 256) || DEFAULT_ERROR_MESSAGE };
}

/**
 * In-process, bounded job queue shared by browser and Node adapters.
 * It is intentionally not a durable or distributed queue.
 */
export function createJobOrchestrator({
  concurrency = 2,
  maxQueued = 100,
  maxRecords = 500,
  maxListenersPerEvent = 64,
  onListenerError = () => {},
} = {}) {
  assertLimit('concurrency', concurrency, { max: 64 });
  assertLimit('maxQueued', maxQueued, { max: 10_000 });
  assertLimit('maxRecords', maxRecords, { max: 10_000 });

  const handlers = new Map();
  const records = new Map();
  const idempotency = new Map();
  const queue = [];
  const controllers = new Map();
  const activeTokens = new Map();
  const bus = createEventBus({ maxListenersPerEvent, onListenerError });
  let inFlight = 0;
  let sequence = 0;
  let accepting = true;

  function publish(job, payload = null) {
    const event = createJobEvent({
      jobId: job.id,
      eventId: `evt_${++sequence}`,
      state: job.state,
      progress: job.progress,
      payload,
      error: job.error,
    });
    bus.emit('job', event);
    bus.emit(`job:${job.state}`, event);
  }

  function update(job, next) {
    records.set(job.id, next);
    publish(next);
    prune();
    return next;
  }

  function prune() {
    if (records.size <= maxRecords) return;
    const terminal = [...records.values()]
      .filter((job) => ['succeeded', 'failed', 'cancelled'].includes(job.state))
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    while (records.size > maxRecords && terminal.length) {
      const drop = terminal.shift();
      records.delete(drop.id);
      for (const [key, id] of [...idempotency.entries()]) {
        if (id === drop.id) idempotency.delete(key);
      }
    }
  }

  function makeRecordRoom(excludeId) {
    if (records.size < maxRecords) return;
    const terminal = [...records.values()]
      .filter((job) => job.id !== excludeId && ['succeeded', 'failed', 'cancelled'].includes(job.state))
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    if (!terminal.length) throw new Error('Job record capacity exhausted');
    const drop = terminal[0];
    records.delete(drop.id);
    for (const [key, id] of [...idempotency.entries()]) {
      if (id === drop.id) idempotency.delete(key);
    }
  }

  function queueSize() {
    return queue.length;
  }

  async function runOne(jobId) {
    const current = records.get(jobId);
    if (!current || current.state !== 'queued') return;
    const handler = handlers.get(current.type);
    if (!handler) {
      update(current, transitionJob(current, 'failed', { error: { code: 'NO_HANDLER', message: `No handler for ${current.type}` } }));
      return;
    }
    const ac = new AbortController();
    controllers.set(jobId, ac);
    const token = Symbol(jobId);
    activeTokens.set(jobId, token);
    inFlight += 1;
    let running = transitionJob(current, 'running', { progress: 0 });
    update(current, running);
    try {
      const result = await handler({
        job: running,
        input: running.input,
        signal: ac.signal,
        report(progress, payload) {
          const live = records.get(jobId);
          if (!live || live.state !== 'running' || activeTokens.get(jobId) !== token) return;
          const next = { ...live, progress: Math.min(1, Math.max(0, Number(progress) || 0)), updatedAt: new Date().toISOString() };
          records.set(jobId, Object.freeze(next));
          publish(next, payload ?? null);
        },
      });
      const live = records.get(jobId);
      if (!live || live.state !== 'running' || activeTokens.get(jobId) !== token) return;
      update(live, transitionJob(live, 'succeeded', { result: result ?? null }));
    } catch (error) {
      const live = records.get(jobId);
      if (!live || live.state !== 'running' || activeTokens.get(jobId) !== token) return;
      if (ac.signal.aborted) {
        update(live, transitionJob(live, 'cancelled'));
      } else {
        update(live, transitionJob(live, 'failed', { error: normalizePublicError(error) }));
      }
    } finally {
      controllers.delete(jobId);
      activeTokens.delete(jobId);
      inFlight = Math.max(0, inFlight - 1);
      pump();
    }
  }

  function pump() {
    while (accepting && inFlight < concurrency && queue.length) {
      const nextId = queue.shift();
      void runOne(nextId);
    }
  }

  function register(type, handler) {
    if (typeof type !== 'string' || !/^[a-z][a-z0-9:_-]{0,63}$/i.test(type)) throw new TypeError('Invalid job type');
    if (typeof handler !== 'function') throw new TypeError('Handler must be a function');
    handlers.set(type, handler);
    return () => handlers.delete(type);
  }

  function unregister(type) {
    return handlers.delete(type);
  }

  function submit({ id, type, input = null, metadata = {}, idempotencyKey = null } = {}) {
    if (!accepting) throw new Error('Orchestrator is closed');
    if (typeof id !== 'string' || !id.trim() || id.length > MAX_ID_LENGTH) throw new TypeError('Invalid job id');
    if (typeof type !== 'string' || !handlers.has(type)) throw new TypeError('Unknown or unregistered job type');
    const scopedKey = typeof idempotencyKey === 'string' && idempotencyKey.trim()
      ? `${type}:${idempotencyKey.trim().slice(0, MAX_ID_LENGTH)}`
      : null;
    if (scopedKey && idempotency.has(scopedKey)) {
      const existingId = idempotency.get(scopedKey);
      const existing = records.get(existingId);
      if (existing) return existing;
      idempotency.delete(scopedKey);
    }
    if (queueSize() >= maxQueued) throw new Error('Job queue is full');
    const existing = records.get(id.trim());
    if (existing && !(['succeeded', 'failed', 'cancelled'].includes(existing.state) && records.size >= maxRecords)) {
      throw new Error(`Job id already exists: ${id.trim()}`);
    }
    makeRecordRoom(id.trim());

    const job = createJobRecord({ id: id.trim(), type, input, metadata });
    records.set(job.id, job);
    if (scopedKey) idempotency.set(scopedKey, job.id);
    queue.push(job.id);
    publish(job);
    pump();
    return records.get(job.id);
  }

  function cancel(id) {
    const current = records.get(id);
    if (!current || !['queued', 'running'].includes(current.state)) return false;
    if (current.state === 'queued') {
      const queuedIndex = queue.indexOf(id);
      if (queuedIndex !== -1) queue.splice(queuedIndex, 1);
      update(current, transitionJob(current, 'cancelled'));
      return true;
    }
    controllers.get(id)?.abort();
    update(current, transitionJob(current, 'cancelled'));
    return true;
  }

  function get(id) {
    return records.get(id) ?? null;
  }

  function list(options = {}) {
    const { state, type } = options;
    const limit = options.limit === undefined ? Math.min(100, maxRecords) : options.limit;
    assertLimit('limit', limit, { max: maxRecords });
    return [...records.values()]
      .filter((job) => (state === undefined || job.state === state) && (type === undefined || job.type === type))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  function close() {
    if (!accepting) return false;
    accepting = false;
    for (const job of [...records.values()]) {
      if (job.state === 'queued') update(job, transitionJob(job, 'cancelled'));
      else if (job.state === 'running') {
        controllers.get(job.id)?.abort();
        update(job, transitionJob(job, 'cancelled'));
      }
    }
    queue.length = 0;
    bus.close();
    return true;
  }

  return Object.freeze({
    register,
    unregister,
    submit,
    cancel,
    get,
    list,
    on: bus.on,
    once: bus.once,
    stats() {
      const counts = { queued: 0, running: 0, succeeded: 0, failed: 0, cancelled: 0 };
      for (const job of records.values()) counts[job.state]++;
      return Object.freeze({ accepting, concurrency, inFlight, ...counts, registeredTypes: handlers.size, records: records.size });
    },
    close,
  });
}
