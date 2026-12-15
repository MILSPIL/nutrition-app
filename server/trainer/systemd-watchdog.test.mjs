// Stage 2: a heartbeat helper that dies on its own is reported once through onLost; after our own
// close it is expected and silent. Without onLost the old behaviour stays: exit code 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { startSystemdWatchdog } from './systemd-watchdog.mjs';

function fakeHelper() {
  const child = new EventEmitter();
  child.stdin = new PassThrough();
  child.written = [];
  child.stdin.on('data', chunk => child.written.push(String(chunk)));
  return child;
}

function withNotifySocket(fn) {
  const previous = process.env.NOTIFY_SOCKET;
  process.env.NOTIFY_SOCKET = '/run/synthetic/notify';
  try { return fn(); } finally {
    if (previous === undefined) delete process.env.NOTIFY_SOCKET; else process.env.NOTIFY_SOCKET = previous;
  }
}

test('helper lost on its own: onLost once', () => withNotifySocket(() => {
  const child = fakeHelper(); const lost = [];
  const watchdog = startSystemdWatchdog({ spawnHelper: () => child, onLost: () => lost.push('lost') });
  watchdog.ready();
  child.emit('exit', 1, null);
  child.emit('error', Error('late'));
  assert.deepEqual(lost, ['lost']);
  watchdog.close();
}));

test('helper ending after our close is not a loss', () => withNotifySocket(() => {
  const child = fakeHelper(); const lost = [];
  const watchdog = startSystemdWatchdog({ spawnHelper: () => child, onLost: () => lost.push('lost') });
  watchdog.ready();
  watchdog.close();
  child.emit('exit', 0, null);
  assert.deepEqual(lost, []);
}));

test('without onLost a lost helper still sets exit code 1', () => withNotifySocket(() => {
  const child = fakeHelper(); const previous = process.exitCode;
  try {
    const watchdog = startSystemdWatchdog({ spawnHelper: () => child });
    watchdog.ready();
    child.emit('exit', 1, null);
    assert.equal(process.exitCode, 1);
    watchdog.close();
  } finally { process.exitCode = previous; }
}));
