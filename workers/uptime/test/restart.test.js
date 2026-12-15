// Stage 2 (K17): the API reports its process start time; the watchdog tells the owner about a
// restart it did not already report as an outage. Nightly restarts by needrestart stay quiet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyDoc, applyRun, ackResults } from '../src/policy.js';
import { classifyHealth, runCheck } from '../src/probe.js';
import { json } from './helpers.js';

const MIN = 60_000;
const STEP = 5 * MIN;
const HOUR = 60 * MIN;
// 10.12.2026 12:00 UTC = 14:00 у Києві (зима, UTC+2).
const T0 = Date.UTC(2026, 11, 10, 12, 0);
// Нічне вікно автооновлень сервера: 03:00 UTC = 05:00 у Києві.
const NIGHT = Date.UTC(2026, 11, 11, 3, 0);

const OK = startedAt => ({
  ok: true,
  startedAt,
  last: { health: { ok: true, code: 'ок' }, state: { ok: true, code: 'ок' } },
});
const FAIL = {
  ok: false,
  startedAt: null,
  last: { health: { ok: false, code: 'HTTP 503, не JSON' }, state: { ok: false, code: 'HTTP 503, не JSON' } },
};

function sim(at, startedAt) {
  const s = {
    doc: emptyDoc(),
    run(t, run) {
      const result = applyRun(s.doc, t, run);
      s.doc = ackResults(result.doc, result.outbox.map(m => ({ id: m.id, ok: true })));
      return result;
    },
    kinds: result => result.outbox.map(m => m.kind),
    texts: result => result.outbox.map(m => m.text),
    restarts: key => s.doc.months[key]?.restarts ?? 0,
  };
  s.run(at, OK(startedAt));
  return s;
}

test('K17 перша поява startedAt запамʼятовується без повідомлення', () => {
  const s = sim(T0 - STEP, T0 - HOUR);
  assert.equal(s.doc.lastStartedAt, T0 - HOUR);
  assert.deepEqual(s.run(T0, OK(T0 - HOUR)).outbox, []);
  assert.equal(s.restarts('2026-12'), 0);
});

test('K17 зміна startedAt у фазі ok дає одне «перезапускався» з часом старту', () => {
  const s = sim(T0 - STEP, T0 - HOUR);
  const result = s.run(T0, OK(T0 - 2 * MIN));
  assert.deepEqual(s.kinds(result), ['restart']);
  assert.deepEqual(s.texts(result), ['Тренер SciSense перезапускався о 13:58 і працює.']);
  assert.equal(s.restarts('2026-12'), 1);
  assert.deepEqual(s.run(T0 + STEP, OK(T0 - 2 * MIN)).outbox, []);
});

test('K17 не частіше одного повідомлення на годину, але лічильник рахує всі', () => {
  const s = sim(T0 - STEP, T0 - HOUR);
  assert.deepEqual(s.kinds(s.run(T0, OK(T0 - MIN))), ['restart']);
  assert.deepEqual(s.run(T0 + STEP, OK(T0 + STEP - MIN)).outbox, []);
  assert.deepEqual(s.run(T0 + 2 * STEP, OK(T0 + 2 * STEP - MIN)).outbox, []);
  assert.equal(s.restarts('2026-12'), 3);
  assert.deepEqual(s.kinds(s.run(T0 + HOUR, OK(T0 + HOUR - MIN))), ['restart']);
});

test('K17 перезапуск, який закінчив простій, дає лише «знову працює»', () => {
  const s = sim(T0 - STEP, T0 - HOUR);
  s.run(T0, FAIL);
  s.run(T0 + STEP, FAIL);
  const back = s.run(T0 + 2 * STEP, OK(T0 + 2 * STEP - MIN));
  assert.deepEqual(s.kinds(back), ['recovery']);
  assert.equal(s.doc.lastStartedAt, T0 + 2 * STEP - MIN);
  assert.equal(s.restarts('2026-12'), 1);
});

test('K17 один невдалий запуск і новий startedAt: «перезапускався», бо тривоги не було', () => {
  const s = sim(T0 - STEP, T0 - HOUR);
  s.run(T0, FAIL);
  assert.deepEqual(s.kinds(s.run(T0 + STEP, OK(T0 + STEP - MIN))), ['restart']);
});

test('K17 нічне вікно: перезапуск о 03:00 UTC після фази ok мовчить і не зсуває годинну межу', () => {
  const s = sim(NIGHT - STEP, NIGHT - 10 * HOUR);
  const quiet = s.run(NIGHT + STEP, OK(NIGHT + 40_000));
  assert.deepEqual(quiet.outbox, []);
  assert.equal(s.doc.lastStartedAt, NIGHT + 40_000);
  assert.equal(s.doc.lastRestartNoticeAt, null);
  assert.equal(s.restarts('2026-12'), 1);
  // Справжній перезапуск о 03:40 UTC (поза вікном) приходить, хоч минуло менше години.
  const real = s.run(NIGHT + 45 * MIN, OK(NIGHT + 40 * MIN));
  assert.deepEqual(s.texts(real), ['Тренер SciSense перезапускався о 05:40 і працює.']);
});

test('K17 нічне вікно рахується за startedAt, а не за часом запуску сторожа', () => {
  const s = sim(NIGHT - STEP, NIGHT - 10 * HOUR);
  // Старт о 03:29 UTC (у вікні), помічений сторожем о 03:35 UTC: тихо.
  assert.deepEqual(s.run(NIGHT + 35 * MIN, OK(NIGHT + 29 * MIN)).outbox, []);
  // Старт о 02:50 UTC (до вікна), помічений о 02:55: повідомлення.
  const s2 = sim(NIGHT - 3 * HOUR, NIGHT - 10 * HOUR);
  assert.deepEqual(s2.kinds(s2.run(NIGHT - 5 * MIN, OK(NIGHT - 10 * MIN))), ['restart']);
});

test('K17 нічне вікно не глушить тривогу «не відповідає»', () => {
  const s = sim(NIGHT - STEP, NIGHT - 10 * HOUR);
  assert.deepEqual(s.run(NIGHT + STEP, FAIL).outbox, []);
  assert.deepEqual(s.kinds(s.run(NIGHT + 2 * STEP, FAIL)), ['alarm']);
  assert.deepEqual(s.kinds(s.run(NIGHT + 3 * STEP, OK(NIGHT + 14 * MIN))), ['recovery']);
});

test('K17 нічне вікно не глушить перехід suspect -> ok з новим startedAt', () => {
  const s = sim(NIGHT - STEP, NIGHT - 10 * HOUR);
  s.run(NIGHT + STEP, FAIL);
  assert.deepEqual(s.kinds(s.run(NIGHT + 2 * STEP, OK(NIGHT + 9 * MIN))), ['restart']);
});

test('K17 без startedAt (старий сервер) стан не міняється і повідомлень немає', () => {
  const s = sim(T0 - STEP, null);
  assert.equal(s.doc.lastStartedAt, null);
  assert.deepEqual(s.run(T0, OK(null)).outbox, []);
  assert.deepEqual(s.run(T0 + STEP, OK(undefined)).outbox, []);
});

test('K17 health віддає startedAt як мілісекунди, лише з коректного ISO', async () => {
  const good = await classifyHealth(json(200, { ok: true, startedAt: '2026-12-15T10:16:40.000Z' }));
  assert.deepEqual(good, { ok: true, code: 'ок', startedAt: Date.UTC(2026, 11, 15, 10, 16, 40) });
  for (const value of [undefined, null, 17, 'вчора', '2026-12-15', {}]) {
    const result = await classifyHealth(json(200, { ok: true, startedAt: value }));
    // Absent or invalid: the old shape, unchanged for the existing probe contract.
    assert.deepEqual(result, { ok: true, code: 'ок' }, String(value));
  }
});

test('K17 runCheck повертає startedAt живої спроби, у невдалого запуску null', async () => {
  const at = '2026-12-15T10:16:40.000Z';
  const alive = async url => (url.includes('/health')
    ? json(200, { ok: true, startedAt: at })
    : json(401, { error: 'unauthorized' }));
  const ok = await runCheck({ fetch: alive, sleep: async () => {}, base: 'https://t.test', origin: 'https://t.test', t: T0 });
  assert.equal(ok.startedAt, Date.parse(at));
  const dead = async () => json(503, { ok: false });
  const bad = await runCheck({ fetch: dead, sleep: async () => {}, base: 'https://t.test', origin: 'https://t.test', t: T0 });
  assert.equal(bad.startedAt, null);
});

// Fable 15.12: the Durable Object already holds a stage 1 document without the stage 2 fields.
test('K17 документ етапу 1 без нових полів: перший прогін лише запамʼятовує, далі перезапуск видно', () => {
  const old = emptyDoc();
  delete old.lastStartedAt; delete old.lastRestartNoticeAt;
  let doc = ackResults(applyRun(old, T0 - 2 * STEP, OK(null)).doc, [{ id: 1, ok: true }]);
  doc.months['2026-12'] = { runs: 5, failedRuns: 0, episodes: 0, gaps: 0, reported: false }; // no `restarts`
  let result = applyRun(doc, T0 - STEP, OK(T0 - HOUR));
  assert.deepEqual(result.outbox, []);
  assert.equal(result.doc.months['2026-12'].restarts, 0);
  doc = result.doc;
  result = applyRun(doc, T0, OK(T0 - MIN));
  assert.deepEqual(result.outbox.map(m => m.kind), ['restart']);
  assert.equal(result.doc.months['2026-12'].restarts, 1);
});

test('K17 перезапуски, приховані годинною межею, названі числом у наступному повідомленні', () => {
  const s = sim(T0 - STEP, T0 - HOUR);
  assert.deepEqual(s.texts(s.run(T0, OK(T0 - MIN))), ['Тренер SciSense перезапускався о 13:59 і працює.']);
  s.run(T0 + STEP, OK(T0 + STEP - MIN));
  s.run(T0 + 2 * STEP, OK(T0 + 2 * STEP - MIN));
  assert.deepEqual(s.texts(s.run(T0 + HOUR, OK(T0 + HOUR - MIN))),
    ['Тренер SciSense перезапускався 3 рази після попереднього повідомлення, востаннє о 14:59, і працює.']);
});
