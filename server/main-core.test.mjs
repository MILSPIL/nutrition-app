// Stage 2 (K14 and clean stop): how the server process ends. systemd restarts the service after any
// exit; the exit code is what tells a crash (70) or a refused start (71) from a normal stop (0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { runMain, EXIT_FATAL, EXIT_START_REFUSED } from './main-core.mjs';

const tick = () => new Promise(resolve => setImmediate(resolve));

function world({ start, close } = {}) {
  const w = { log: [], exits: [] };
  w.proc = Object.assign(new EventEmitter(), {
    exitCode: undefined,
    exit: code => { w.exits.push(code); w.log.push('exit:' + code); },
  });
  w.watchdog = null;
  w.startWatchdog = ({ onLost }) => {
    w.onLost = onLost;
    w.watchdog = {
      ready: () => w.log.push('watchdog.ready'),
      close: () => w.log.push('watchdog.close'),
    };
    return w.watchdog;
  };
  w.runtime = {
    listen: async () => { w.log.push('listen'); },
    close: close ?? (async () => { w.log.push('runtime.close'); }),
  };
  w.createPersonal = start ?? (async (manifest, { onFatal }) => { w.onFatal = onFatal; return w.runtime; });
  w.run = (extra = {}) => runMain({
    loadManifest: async () => ({ version: 3 }),
    createPersonal: w.createPersonal,
    startWatchdog: w.startWatchdog,
    proc: w.proc,
    log: { log: () => {}, error: line => w.log.push('error:' + line) },
    closeLimitMs: 50,
    ...extra,
  });
  return w;
}

test('codes are the agreed ones', () => {
  assert.equal(EXIT_FATAL, 70);
  assert.equal(EXIT_START_REFUSED, 71);
});

test('K14 fatal error: close everything, then exit 70', async () => {
  const w = world();
  await w.run();
  assert.deepEqual(w.log, ['listen', 'watchdog.ready']);
  w.onFatal();
  await tick(); await tick();
  assert.deepEqual(w.log.slice(2), ['watchdog.close', 'runtime.close', 'exit:70']);
});

test('K14 fatal error with a hanging close still exits 70 after the limit', async () => {
  const w = world({ close: () => new Promise(() => {}) });
  await w.run();
  w.onFatal();
  await new Promise(resolve => setTimeout(resolve, 120));
  assert.deepEqual(w.exits, [70]);
});

test('K14 a second fatal report does not exit twice', async () => {
  const w = world();
  await w.run();
  w.onFatal(); w.onFatal();
  await tick(); await tick();
  assert.deepEqual(w.exits, [70]);
});

test('K14 refused start: close what started, exit 71', async () => {
  const w = world({ start: async () => { throw Error('activation_missing'); } });
  await w.run();
  await tick();
  assert.deepEqual(w.exits, [71]);
  assert.ok(w.log.includes('watchdog.close'));
  assert.ok(w.log.includes('error:' + JSON.stringify({ event: 'server_start_refused' })));
});

test('K14 heartbeat helper lost on its own is a crash: exit 70', async () => {
  const w = world();
  await w.run();
  w.onLost();
  await tick(); await tick();
  assert.deepEqual(w.exits, [70]);
});

test('SIGTERM is a normal stop: heartbeat closed first, then the runtime, exit code 0', async () => {
  const w = world();
  await w.run();
  w.proc.emit('SIGTERM');
  // systemd signals the whole control group: the helper dies too and reports it after our stop began.
  w.onLost();
  await tick(); await tick();
  assert.deepEqual(w.log.slice(2), ['watchdog.close', 'runtime.close']);
  assert.deepEqual(w.exits, []);
  assert.equal(w.proc.exitCode, 0);
});

test('SIGTERM with a failing close ends with code 1, not a crash code', async () => {
  const w = world({ close: async () => { throw Error('personal_shutdown_incomplete'); } });
  await w.run();
  w.proc.emit('SIGTERM');
  await tick(); await tick();
  assert.deepEqual(w.exits, []);
  assert.equal(w.proc.exitCode, 1);
});

test('SIGTERM during start is honoured once the start finishes', async () => {
  let finish;
  const w = world({ start: (manifest, { onFatal }) => new Promise(resolve => { w.onFatal = onFatal; finish = resolve; }) });
  const running = w.run();
  await tick();
  w.proc.emit('SIGTERM');
  finish(w.runtime);
  await running; await tick(); await tick();
  assert.ok(!w.log.includes('watchdog.ready'));
  assert.ok(w.log.includes('runtime.close'));
  assert.deepEqual(w.exits, []);
  assert.equal(w.proc.exitCode, 0);
});
