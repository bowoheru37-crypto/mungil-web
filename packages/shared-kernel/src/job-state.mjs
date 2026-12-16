export const JOB_STATES = Object.freeze(['queued', 'running', 'succeeded', 'failed', 'cancelled']);
const TERMINAL = new Set(['succeeded', 'failed', 'cancelled']);
const TRANSITIONS = Object.freeze({
  queued: new Set(['running', 'cancelled', 'failed']),
  running: new Set(['succeeded', 'failed', 'cancelled']),
  succeeded: new Set(), failed: new Set(), cancelled: new Set(),
});

export function canTransitionJob(from, to) {
  return Boolean(TRANSITIONS[from]?.has(to));
}

export function transitionJob(job, nextState, { progress, result, error } = {}) {
  if (!job || typeof job !== 'object' || !JOB_STATES.includes(job.state)) throw new TypeError('Invalid job record');
  if (!canTransitionJob(job.state, nextState)) throw new Error(`Invalid job transition: ${job.state} -> ${nextState}`);
  const next = { ...job, state: nextState, updatedAt: new Date().toISOString() };
  if (progress !== undefined) {
    if (!Number.isFinite(progress) || progress < 0 || progress > 1) throw new RangeError('Progress must be between 0 and 1');
    next.progress = progress;
  }
  if (nextState === 'succeeded') { next.progress = 1; next.result = result ?? null; next.error = null; }
  if (nextState === 'failed') next.error = { code: String(error?.code || 'JOB_FAILED'), message: String(error?.message || 'Job failed') };
  if (nextState === 'cancelled') next.error = null;
  if (TERMINAL.has(nextState)) next.completedAt = next.updatedAt;
  return Object.freeze(next);
}

export function createJobRecord({ id, type, input = null, metadata = {} } = {}) {
  if (typeof id !== 'string' || !id.trim() || id.length > 128) throw new TypeError('Invalid job id');
  if (typeof type !== 'string' || !/^[a-z][a-z0-9:_-]{0,63}$/i.test(type)) throw new TypeError('Invalid job type');
  return Object.freeze({ id: id.trim(), type, state: 'queued', progress: 0, input, metadata, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), completedAt: null, result: null, error: null });
}
