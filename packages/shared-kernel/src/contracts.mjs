export const CONTRACT_VERSION = 1;
const MAX_ID_LENGTH = 128;

export function isPlainRecord(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function createApiEnvelope({ requestId, data = null, error = null, meta = {} } = {}) {
  const id = typeof requestId === 'string' && requestId.trim()
    ? requestId.trim().slice(0, MAX_ID_LENGTH)
    : `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const normalizedError = error == null ? null : {
    code: typeof error.code === 'string' ? error.code.slice(0, 64) : 'INTERNAL_ERROR',
    message: typeof error.message === 'string' ? error.message.slice(0, 512) : 'Request failed',
    retryable: error.retryable === true,
  };
  return {
    version: CONTRACT_VERSION,
    requestId: id,
    ok: normalizedError === null,
    data: normalizedError ? null : data,
    error: normalizedError,
    meta: isPlainRecord(meta) ? meta : {},
  };
}

export function validateApiEnvelope(value) {
  if (!isPlainRecord(value)) return false;
  if (value.version !== CONTRACT_VERSION) return false;
  if (typeof value.requestId !== 'string' || !value.requestId.trim() || value.requestId.length > MAX_ID_LENGTH) return false;
  if (typeof value.ok !== 'boolean' || !isPlainRecord(value.meta)) return false;
  if (value.ok) return value.error === null;
  return value.data === null && isPlainRecord(value.error)
    && typeof value.error.code === 'string'
    && typeof value.error.message === 'string'
    && typeof value.error.retryable === 'boolean';
}

export function createJobEvent({ jobId, eventId, state, progress = null, payload = null, error = null } = {}) {
  if (typeof jobId !== 'string' || !jobId.trim() || jobId.length > MAX_ID_LENGTH) throw new TypeError('Invalid jobId');
  if (typeof state !== 'string' || !['queued', 'running', 'succeeded', 'failed', 'cancelled'].includes(state)) throw new TypeError('Invalid job state');
  if (progress !== null && (!Number.isFinite(progress) || progress < 0 || progress > 1)) throw new RangeError('Progress must be between 0 and 1');
  return Object.freeze({
    version: CONTRACT_VERSION,
    eventId: typeof eventId === 'string' && eventId ? eventId.slice(0, MAX_ID_LENGTH) : `evt_${Date.now().toString(36)}`,
    jobId: jobId.trim(), state, progress, payload,
    error: error == null ? null : { code: String(error.code || 'JOB_FAILED').slice(0, 64), message: String(error.message || 'Job failed').slice(0, 512) },
    emittedAt: new Date().toISOString(),
  });
}
