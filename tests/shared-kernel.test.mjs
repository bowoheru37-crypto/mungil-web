import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createApiEnvelope,
  validateApiEnvelope,
  createEventBus,
  createJobRecord,
  transitionJob,
  canTransitionJob,
} from '../packages/shared-kernel/src/index.mjs';

test('event bus delivers, unsubscribes, and removes once listeners', () => {
  const bus = createEventBus();
  let calls = 0;
  const off = bus.on('sample:event', () => { calls += 1; });
  bus.once('sample:event', () => { calls += 10; });
  assert.equal(bus.emit('sample:event'), 2);
  assert.equal(bus.emit('sample:event'), 1);
  off();
  assert.equal(bus.emit('sample:event'), 0);
  assert.equal(calls, 11);
  assert.equal(bus.listenerCount('sample:event'), 0);
});

test('event bus isolates listener failures and enforces listener bounds', () => {
  const errors = [];
  const bus = createEventBus({
    maxListenersPerEvent: 1,
    onListenerError: (error, type) => errors.push([error.message, type]),
  });
  bus.on('safe', () => { throw new Error('listener failed'); });
  assert.throws(() => bus.on('safe', () => {}), /Listener limit/);
  assert.equal(bus.emit('safe'), 1);
  assert.deepEqual(errors, [['listener failed', 'safe']]);
  bus.close();
  assert.throws(() => bus.on('safe', () => {}), /closed/);
});

test('API envelopes normalize success and failure consistently', () => {
  const success = createApiEnvelope({ requestId: ' req-1 ', data: { ok: true } });
  assert.equal(success.requestId, 'req-1');
  assert.equal(success.ok, true);
  assert.equal(validateApiEnvelope(success), true);
  const failure = createApiEnvelope({ requestId: 'req-2', error: { code: 'NO_ACCESS', message: 'Denied' } });
  assert.equal(failure.ok, false);
  assert.equal(failure.data, null);
  assert.equal(validateApiEnvelope(failure), true);
  assert.equal(validateApiEnvelope({ ...success, version: 99 }), false);
});

test('job state transitions are valid and terminal states cannot reopen', () => {
  const queued = createJobRecord({ id: 'job-1', type: 'build' });
  assert.equal(canTransitionJob('queued', 'running'), true);
  assert.equal(canTransitionJob('succeeded', 'running'), false);
  const running = transitionJob(queued, 'running', { progress: 0.25 });
  assert.equal(running.progress, 0.25);
  const done = transitionJob(running, 'succeeded', { result: { artifact: 'ok' } });
  assert.equal(done.progress, 1);
  assert.deepEqual(done.result, { artifact: 'ok' });
  assert.throws(() => transitionJob(done, 'running'), /Invalid job transition/);
  assert.throws(() => transitionJob(running, 'running', { progress: 2 }), /Progress/);
});
