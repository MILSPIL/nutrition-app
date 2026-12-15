import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyHealth, classifyState, runCheck } from '../src/probe.js';
import { json, html, redirect, timeoutError, fakeFetch } from './helpers.js';

const BASE = 'https://trainer.test';
const ORIGIN = 'https://ntzg.pp.ua';
const T = Date.UTC(2026, 11, 10, 12, 0);

const healthy = () => json(200, { ok: true, inferenceEnabled: true });
const locked = () => json(401, { error: 'unauthorized' });
const byRoute = (health, state) => url => (url.includes('/meal-api/health') ? health() : state());

function harness(handler) {
  const fetch = fakeFetch(handler);
  const sleeps = [];
  const timeouts = [];
  const run = () => runCheck({
    fetch,
    sleep: async ms => { sleeps.push(ms); },
    timeoutSignal: ms => { timeouts.push(ms); return AbortSignal.timeout(60_000); },
    base: BASE,
    origin: ORIGIN,
    t: T,
  });
  return { fetch, sleeps, timeouts, run };
}

test('K3 health: успіх лише 200 з JSON ok:true', async () => {
  const cases = [
    [healthy(), { ok: true, code: 'ок' }],
    [json(200, { ok: false }), { ok: false, code: 'ok:false' }],
    [html(200), { ok: false, code: 'HTTP 200, не JSON' }],
    [html(503), { ok: false, code: 'HTTP 503, не JSON' }],
    [json(503, { error: 'unavailable' }), { ok: false, code: 'HTTP 503' }],
    [redirect(), { ok: false, code: 'HTTP 302, не JSON' }],
  ];
  for (const [response, expected] of cases) assert.deepEqual(await classifyHealth(response), expected);
});

test('K3 тренер без токена: успіх лише 401 або 429 з JSON-полем error', async () => {
  const cases = [
    [locked(), { ok: true, code: 'ок' }],
    [json(429, { error: 'rate_limited' }), { ok: true, code: 'ок' }],
    [json(401, {}), { ok: false, code: 'HTTP 401' }],
    [json(403, { error: 'origin_forbidden' }), { ok: false, code: 'HTTP 403' }],
    [json(404, { error: 'not_found' }), { ok: false, code: 'HTTP 404' }],
    [json(503, { error: 'unavailable' }), { ok: false, code: 'HTTP 503' }],
    [html(503), { ok: false, code: 'HTTP 503, не JSON' }],
    [html(200), { ok: false, code: 'HTTP 200, не JSON' }],
    [json(200, { state: 'idle' }), { ok: false, code: 'HTTP 200' }],
    [redirect(), { ok: false, code: 'HTTP 302, не JSON' }],
  ];
  for (const [response, expected] of cases) assert.deepEqual(await classifyState(response), expected);
});

test('K3 запити: дві адреси, Origin, без переадресації, таймаут 30 с, без токена', async () => {
  const h = harness(byRoute(healthy, locked));
  const run = await h.run();
  assert.equal(run.ok, true);
  assert.deepEqual(h.fetch.calls.map(c => c.url).sort(), [
    `${BASE}/meal-api/health?t=${T}`,
    `${BASE}/meal-api/trainer/state?t=${T}`,
  ]);
  for (const { init } of h.fetch.calls) {
    const headers = new Headers(init.headers);
    assert.equal(init.method ?? 'GET', 'GET');
    assert.equal(headers.get('origin'), ORIGIN);
    assert.equal(headers.get('authorization'), null);
    assert.equal(init.redirect, 'manual');
    assert.ok(init.signal instanceof AbortSignal);
  }
  assert.deepEqual(h.timeouts, [30_000, 30_000]);
  assert.deepEqual(h.sleeps, []);
  assert.equal(run.attempts.length, 1);
  assert.deepEqual(run.last, { health: { ok: true, code: 'ок' }, state: { ok: true, code: 'ок' } });
});

test('K3 таймаут і обрив мережі це невдача з назвою причини', async () => {
  const h = harness(url => (url.includes('/meal-api/health') ? timeoutError() : new TypeError(`fetch failed ${url}`)));
  const run = await h.run();
  assert.equal(run.ok, false);
  assert.deepEqual(run.last, {
    health: { ok: false, code: 'таймаут' },
    state: { ok: false, code: 'немає зʼєднання' },
  });
  assert.equal(h.fetch.calls.length, 4);
  assert.deepEqual(h.sleeps, [20_000]);
  assert.equal(JSON.stringify(run).includes(BASE), false);
});

test('K3 повільна, але правильна відповідь це успіх', async () => {
  const fetch = fakeFetch(async url => {
    await new Promise(resolve => setTimeout(resolve, 40));
    return url.includes('/meal-api/health') ? healthy() : locked();
  });
  const run = await runCheck({
    fetch, sleep: async () => {}, timeoutSignal: () => AbortSignal.timeout(2_000), base: BASE, origin: ORIGIN, t: T,
  });
  assert.equal(run.ok, true);
});

test('K4 перша спроба невдала, повтор успішний: запуск успішний', async () => {
  const h = harness((url, init, n) => {
    if (url.includes('/meal-api/health')) return healthy();
    return n <= 2 ? html(503) : locked();
  });
  const run = await h.run();
  assert.equal(run.ok, true);
  assert.equal(run.attempts.length, 2);
  assert.deepEqual(h.sleeps, [20_000]);
  assert.equal(h.fetch.calls.length, 4);
  assert.deepEqual(run.attempts[0].state, { ok: false, code: 'HTTP 503, не JSON' });
  assert.deepEqual(run.last, { health: { ok: true, code: 'ок' }, state: { ok: true, code: 'ок' } });
});

test('K4 кожен запит успішний лише в різних спробах: запуск невдалий', async () => {
  const h = harness((url, init, n) => {
    const first = n <= 2;
    if (url.includes('/meal-api/health')) return first ? healthy() : html(503);
    return first ? html(503) : locked();
  });
  const run = await h.run();
  assert.equal(run.ok, false);
  assert.equal(run.attempts.length, 2);
  assert.deepEqual(run.last, {
    health: { ok: false, code: 'HTTP 503, не JSON' },
    state: { ok: true, code: 'ок' },
  });
});

test('K4 обидві спроби невдалі: запуск невдалий, пауза рівно одна', async () => {
  const h = harness(byRoute(() => html(503), () => html(503)));
  const run = await h.run();
  assert.equal(run.ok, false);
  assert.deepEqual(h.sleeps, [20_000]);
  assert.equal(h.fetch.calls.length, 4);
});
