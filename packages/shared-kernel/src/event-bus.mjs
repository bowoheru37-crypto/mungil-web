export function createEventBus({ maxListenersPerEvent = 32, onListenerError = () => {} } = {}) {
  if (!Number.isInteger(maxListenersPerEvent) || maxListenersPerEvent < 1 || maxListenersPerEvent > 256) {
    throw new RangeError('maxListenersPerEvent must be between 1 and 256');
  }
  const listeners = new Map();
  let closed = false;

  function on(type, listener, { once = false } = {}) {
    if (closed) throw new Error('Event bus is closed');
    if (typeof type !== 'string' || !/^[a-z][a-z0-9:_-]{0,95}$/i.test(type)) throw new TypeError('Invalid event type');
    if (typeof listener !== 'function') throw new TypeError('Listener must be a function');
    const set = listeners.get(type) ?? new Set();
    if (set.size >= maxListenersPerEvent) throw new RangeError(`Listener limit reached for ${type}`);
    const entry = { listener, once };
    set.add(entry); listeners.set(type, set);
    let active = true;
    return () => {
      if (!active) return;
      active = false; set.delete(entry);
      if (set.size === 0) listeners.delete(type);
    };
  }

  function emit(type, payload) {
    if (closed) return 0;
    const set = listeners.get(type);
    if (!set?.size) return 0;
    let delivered = 0;
    for (const entry of [...set]) {
      if (!set.has(entry)) continue;
      if (entry.once) set.delete(entry);
      delivered++;
      try { entry.listener(payload); }
      catch (error) { try { onListenerError(error, type); } catch { /* isolated */ } }
    }
    if (set.size === 0) listeners.delete(type);
    return delivered;
  }

  function clear(type) {
    if (type === undefined) listeners.clear();
    else listeners.delete(type);
  }

  function close() { clear(); closed = true; }
  function listenerCount(type) { return listeners.get(type)?.size ?? 0; }
  return Object.freeze({ on, once: (type, fn) => on(type, fn, { once: true }), emit, clear, close, listenerCount });
}
