import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyDoc, applyRun, ackResults } from '../src/policy.js';

const MIN = 60_000;
const STEP = 5 * MIN;
const HOUR = 60 * MIN;
// 10.12.2026 12:00 UTC = 14:00 у Києві (зима, UTC+2).
const T0 = Date.UTC(2026, 11, 10, 12, 0);

const OK = { ok: true, last: { health: { ok: true, code: 'ок' }, state: { ok: true, code: 'ок' } } };
const FAIL = {
  ok: false,
  last: { health: { ok: false, code: 'HTTP 503, не JSON' }, state: { ok: false, code: 'таймаут' } },
};

// A tiny driver: keeps the document, applies runs, optionally acknowledges delivery.
function sim({ installed = true, at = T0 - STEP, prefix = '' } = {}) {
  const s = {
    doc: emptyDoc(),
    run(t, run, { deliver = true } = {}) {
      const result = applyRun(s.doc, t, run, { prefix });
      s.doc = result.doc;
      if (deliver) s.ack(result.outbox.map(m => ({ id: m.id, ok: true })));
      return result;
    },
    ack(results) { s.doc = ackResults(s.doc, results); },
    texts: result => result.outbox.map(m => m.text),
    kinds: result => result.outbox.map(m => m.kind),
  };
  if (installed) s.run(at, OK);
  return s;
}

test('K7d перший запуск із порожнім станом дає рівно одне «запущено»', () => {
  const s = sim({ installed: false });
  const first = s.run(T0, OK);
  assert.deepEqual(s.texts(first), [
    'Сторож тренера SciSense запущено. Перевіряю раз на 5 хв і напишу сюди, якщо тренер не відповідатиме.',
  ]);
  assert.deepEqual(s.kinds(first), ['install']);
  assert.equal(first.duplicate, false);
  assert.deepEqual(s.run(T0 + STEP, OK).outbox, []);
  assert.deepEqual(s.run(T0 + 2 * STEP, OK).outbox, []);
});

test('K1 тривога саме на другому невдалому запуску, далі тиша до 6 год', () => {
  const s = sim();
  const first = s.run(T0, FAIL);
  assert.deepEqual(first.outbox, []);
  assert.equal(first.summary.phase, 'suspect');
  const second = s.run(T0 + STEP, FAIL);
  assert.deepEqual(s.texts(second), [
    'Тренер SciSense не відповідає з 14:00. (стан: HTTP 503, не JSON; тренер: таймаут)',
  ]);
  assert.deepEqual(s.kinds(second), ['alarm']);
  assert.deepEqual(second.summary, { phase: 'down', failStreak: 2, queued: 1, duplicate: false });
  assert.deepEqual(s.run(T0 + 2 * STEP, FAIL).outbox, []);
  for (let t = T0 + 3 * STEP; t < T0 + 6 * HOUR; t += STEP) assert.deepEqual(s.run(t, FAIL).outbox, [], String(t));
});

test('K1 нагадування через 6 і 12 год від першої невдачі', () => {
  const s = sim();
  for (let t = T0; t < T0 + 6 * HOUR; t += STEP) s.run(t, FAIL);
  const six = s.run(T0 + 6 * HOUR, FAIL);
  assert.deepEqual(s.texts(six), ['Тренер SciSense досі не відповідає, уже 6 год (з 14:00).']);
  assert.deepEqual(s.kinds(six), ['reminder']);
  for (let t = T0 + 6 * HOUR + STEP; t < T0 + 12 * HOUR; t += STEP) assert.deepEqual(s.run(t, FAIL).outbox, []);
  // 02:00 наступного дня за Києвом: мітка початку вже з датою.
  const twelve = s.run(T0 + 12 * HOUR, FAIL);
  assert.deepEqual(s.texts(twelve), ['Тренер SciSense досі не відповідає, уже 12 год (з 10.12 14:00).']);
});

test('K1 невідправлене нагадування замінюється новішим, а пропущені не накопичуються', () => {
  const s = sim();
  s.run(T0, FAIL);
  s.run(T0 + STEP, FAIL);
  const six = s.run(T0 + 6 * HOUR, FAIL, { deliver: false });
  assert.deepEqual(s.kinds(six), ['reminder']);
  // Розклад мовчав добу без однієї години: одне нагадування з актуальним числом, а не три.
  const late = s.run(T0 + 23 * HOUR, FAIL, { deliver: false });
  assert.deepEqual(s.texts(late), ['Тренер SciSense досі не відповідає, уже 23 год (з 10.12 14:00).']);
  assert.deepEqual(s.run(T0 + 23 * HOUR + STEP, FAIL, { deliver: false }).outbox.length, 1);
});

test('K2 відновлення після доставленої тривоги: одне повідомлення з межами і тривалістю', () => {
  const s = sim();
  s.run(T0, FAIL);
  s.run(T0 + STEP, FAIL);
  s.run(T0 + 2 * STEP, FAIL);
  const back = s.run(T0 + 3 * STEP, OK);
  assert.deepEqual(s.texts(back), ['Тренер SciSense знову працює. Не відповідав з 14:00 до 14:15 (15 хв).']);
  assert.deepEqual(s.kinds(back), ['recovery']);
  assert.equal(back.summary.phase, 'ok');
  assert.deepEqual(s.run(T0 + 4 * STEP, OK).outbox, []);
});

test('K2 тривога й нагадування ще в черзі, а тренер ожив: лишається тільки «знову працює»', () => {
  const s = sim();
  s.run(T0, FAIL);
  const alarm = s.run(T0 + STEP, FAIL, { deliver: false });
  assert.deepEqual(s.kinds(alarm), ['alarm']);
  const reminder = s.run(T0 + 6 * HOUR, FAIL, { deliver: false });
  assert.deepEqual(s.kinds(reminder), ['alarm', 'reminder']);
  const back = s.run(T0 + 6 * HOUR + STEP, OK, { deliver: false });
  assert.deepEqual(s.texts(back), ['Тренер SciSense знову працює. Не відповідав з 14:00 до 20:05 (6 год 5 хв).']);
});

test('K2 один невдалий запуск і успіх: жодного повідомлення, лічильник скинуто', () => {
  const s = sim();
  assert.deepEqual(s.run(T0, FAIL).outbox, []);
  const back = s.run(T0 + STEP, OK);
  assert.deepEqual(back.outbox, []);
  assert.equal(back.summary.phase, 'ok');
  assert.deepEqual(s.run(T0 + 2 * STEP, FAIL).outbox, []);
  const alarm = s.run(T0 + 3 * STEP, FAIL);
  assert.deepEqual(s.texts(alarm), [
    'Тренер SciSense не відповідає з 14:10. (стан: HTTP 503, не JSON; тренер: таймаут)',
  ]);
});

test('K2 повідомлення іншого епізоду відновлення не чіпає', () => {
  const s = sim();
  s.run(T0, FAIL);
  s.run(T0 + STEP, FAIL);
  s.run(T0 + 2 * STEP, OK, { deliver: false });
  s.run(T0 + 3 * STEP, FAIL, { deliver: false });
  const second = s.run(T0 + 4 * STEP, FAIL, { deliver: false });
  assert.deepEqual(s.kinds(second), ['recovery', 'alarm']);
  const back = s.run(T0 + 5 * STEP, OK, { deliver: false });
  assert.deepEqual(s.kinds(back), ['recovery', 'recovery']);
  assert.deepEqual(s.texts(back), [
    'Тренер SciSense знову працює. Не відповідав з 14:00 до 14:10 (10 хв).',
    'Тренер SciSense знову працює. Не відповідав з 14:15 до 14:25 (10 хв).',
  ]);
});

test('K5 тимчасова відмова: повідомлення лишається і йде наступним запуском, після доставки зникає', () => {
  const s = sim();
  s.run(T0, FAIL);
  const alarm = s.run(T0 + STEP, FAIL, { deliver: false });
  const [message] = alarm.outbox;
  s.ack([{ id: message.id, ok: false, permanent: false, code: 'HTTP 500' }]);
  assert.deepEqual(s.doc.outbox.map(m => [m.id, m.attempts, m.lastCode]), [[message.id, 1, 'HTTP 500']]);
  const retry = s.run(T0 + 2 * STEP, FAIL, { deliver: false });
  assert.deepEqual(retry.outbox, [message]);
  s.ack([{ id: message.id, ok: true }]);
  assert.deepEqual(s.run(T0 + 3 * STEP, FAIL).outbox, []);
});

test('K5 постійна відмова: лишається до 24 год, потім зникає', () => {
  const s = sim();
  s.run(T0, FAIL);
  const alarm = s.run(T0 + STEP, FAIL, { deliver: false });
  const id = alarm.outbox[0].id;
  s.ack([{ id, ok: false, permanent: true, code: 'HTTP 401' }]);
  const edge = s.run(T0 + STEP + 24 * HOUR, FAIL, { deliver: false });
  assert.equal(edge.outbox.some(m => m.id === id), true);
  const after = s.run(T0 + 2 * STEP + 24 * HOUR, FAIL, { deliver: false });
  assert.equal(after.outbox.some(m => m.id === id), false);
});

test('K5 у черзі не більше 5: лишаються найновіші', () => {
  const s = sim({ installed: false });
  let t = T0;
  s.run(t, OK, { deliver: false });
  for (let episode = 0; episode < 6; episode += 1) {
    s.run((t += STEP), FAIL, { deliver: false });
    s.run((t += STEP), FAIL, { deliver: false });
    s.run((t += STEP), OK, { deliver: false });
  }
  assert.equal(s.doc.outbox.length, 5);
  assert.deepEqual(s.doc.outbox.map(m => m.kind), ['recovery', 'recovery', 'recovery', 'recovery', 'recovery']);
  const ids = s.doc.outbox.map(m => m.id);
  assert.deepEqual(ids, [...ids].sort((a, b) => a - b));
  assert.equal(ids.at(-1) > ids[0], true);
  assert.equal(s.doc.outbox.some(m => m.kind === 'install'), false);
});

test('K5 підтвердження невідомого номера нічого не ламає', () => {
  const s = sim();
  const before = structuredClone(s.doc);
  s.ack([{ id: 9999, ok: true }, { id: 9998, ok: false, permanent: false, code: 'HTTP 500' }]);
  assert.deepEqual(s.doc, before);
});

test('K6 літо: Київ це UTC+3', () => {
  const summer = Date.UTC(2026, 6, 10, 12, 0);
  const s = sim({ at: summer - STEP });
  s.run(summer, FAIL);
  assert.deepEqual(s.texts(s.run(summer + STEP, FAIL)), [
    'Тренер SciSense не відповідає з 15:00. (стан: HTTP 503, не JSON; тренер: таймаут)',
  ]);
});

test('K6 перехід на літній час 28.03.2027: 02:55 і одразу 04:00', () => {
  // 28.03.2027 00:55 UTC = 02:55 EET; 01:00 UTC = 04:00 EEST.
  const before = Date.UTC(2027, 2, 28, 0, 55);
  const s = sim({ at: before - STEP });
  s.run(before, FAIL);
  s.run(before + STEP, FAIL);
  assert.deepEqual(s.texts(s.run(before + 2 * STEP, OK)), [
    'Тренер SciSense знову працює. Не відповідав з 02:55 до 04:05 (10 хв).',
  ]);
});

test('K6 подія в інший день: мітка з датою; тривалість у годинах після 120 хв', () => {
  // 10.12 21:55 UTC = 23:55 у Києві; тривога о 00:00 наступного дня.
  const night = Date.UTC(2026, 11, 10, 21, 55);
  const s = sim({ at: night - STEP });
  s.run(night, FAIL);
  assert.deepEqual(s.texts(s.run(night + STEP, FAIL)), [
    'Тренер SciSense не відповідає з 10.12 23:55. (стан: HTTP 503, не JSON; тренер: таймаут)',
  ]);
  for (let t = night + 2 * STEP; t < night + 120 * MIN; t += STEP) s.run(t, FAIL);
  assert.deepEqual(s.texts(s.run(night + 120 * MIN, OK)), [
    'Тренер SciSense знову працює. Не відповідав з 10.12 23:55 до 01:55 (120 хв).',
  ]);

  const day = sim();
  day.run(T0, FAIL);
  day.run(T0 + STEP, FAIL);
  for (let t = T0 + 2 * STEP; t < T0 + 125 * MIN; t += STEP) day.run(t, FAIL);
  assert.deepEqual(day.texts(day.run(T0 + 125 * MIN, OK)), [
    'Тренер SciSense знову працює. Не відповідав з 14:00 до 16:05 (2 год 5 хв).',
  ]);
});

test('K6 повідомлення з черги: мітки й тривалість рахуються на момент надсилання', () => {
  // 10.12 21:40 UTC = 23:40 у Києві. Тривогу поставлено о 23:45, а доставляється після опівночі.
  const night = Date.UTC(2026, 11, 10, 21, 40);
  const alarm = sim({ at: night - STEP });
  alarm.run(night, FAIL);
  const sameDay = 'Тренер SciSense не відповідає з 23:40. (стан: HTTP 503, не JSON; тренер: таймаут)';
  assert.deepEqual(alarm.texts(alarm.run(night + STEP, FAIL, { deliver: false })), [sameDay]);
  assert.deepEqual(alarm.texts(alarm.run(night + 3 * STEP, FAIL, { deliver: false })), [sameDay]);
  assert.deepEqual(alarm.texts(alarm.run(night + 4 * STEP, FAIL, { deliver: false })), [
    'Тренер SciSense не відповідає з 10.12 23:40. (стан: HTTP 503, не JSON; тренер: таймаут)',
  ]);

  // Нагадування поставлено на 6-й годині, а йде на 8-й: число годин актуальне.
  const reminder = sim();
  for (let t = T0; t < T0 + 6 * HOUR; t += STEP) reminder.run(t, FAIL);
  assert.deepEqual(reminder.texts(reminder.run(T0 + 6 * HOUR, FAIL, { deliver: false })), [
    'Тренер SciSense досі не відповідає, уже 6 год (з 14:00).',
  ]);
  assert.deepEqual(reminder.texts(reminder.run(T0 + 8 * HOUR, FAIL, { deliver: false })), [
    'Тренер SciSense досі не відповідає, уже 8 год (з 14:00).',
  ]);

  // «Знову працює» поставлено о 23:50, йде після опівночі: обидві мітки з датою, кінець простою той самий.
  const back = sim({ at: night - STEP });
  back.run(night, FAIL);
  back.run(night + STEP, FAIL);
  assert.deepEqual(back.texts(back.run(night + 2 * STEP, OK, { deliver: false })), [
    'Тренер SciSense знову працює. Не відповідав з 23:40 до 23:50 (10 хв).',
  ]);
  assert.deepEqual(back.texts(back.run(night + 4 * STEP, OK, { deliver: false })), [
    'Тренер SciSense знову працює. Не відповідав з 10.12 23:40 до 10.12 23:50 (10 хв).',
  ]);
});

test('K6 префікс стоїть перед кожним текстом', () => {
  const s = sim({ installed: false, prefix: 'ТЕСТ: ' });
  assert.match(s.texts(s.run(T0 - STEP, OK))[0], /^ТЕСТ: Сторож тренера SciSense запущено\./);
  s.run(T0, FAIL);
  assert.match(s.texts(s.run(T0 + STEP, FAIL))[0], /^ТЕСТ: Тренер SciSense не відповідає з 14:00\./);
  assert.match(s.texts(s.run(T0 + 2 * STEP, OK))[0], /^ТЕСТ: Тренер SciSense знову працює\./);
});

test('K7 місячне: рівно раз, не раніше 10:00 1-го числа за Києвом', () => {
  const s = sim();
  // 31.12 23:55, 01.01 00:00 і 09:55 за Києвом: ще рано.
  assert.deepEqual(s.run(Date.UTC(2026, 11, 31, 21, 55), OK).outbox, []);
  assert.deepEqual(s.run(Date.UTC(2026, 11, 31, 22, 0), OK).outbox, []);
  assert.deepEqual(s.run(Date.UTC(2027, 0, 1, 7, 55), OK).outbox, []);
  const report = s.run(Date.UTC(2027, 0, 1, 8, 0), OK);
  assert.deepEqual(s.texts(report), ['Сторож тренера працює. За грудень збоїв: 0.']);
  assert.deepEqual(s.kinds(report), ['monthly']);
  assert.deepEqual(s.run(Date.UTC(2027, 0, 1, 8, 5), OK).outbox, []);
  assert.deepEqual(s.run(Date.UTC(2027, 0, 2, 8, 0), OK).outbox, []);
  // Лютий звітує за січень.
  assert.deepEqual(s.texts(s.run(Date.UTC(2027, 1, 1, 8, 0), OK)), ['Сторож тренера працює. За січень збоїв: 0.']);
});

test('K7 місячне рахує епізоди місяця, в якому вони почались', () => {
  const s = sim();
  for (const start of [T0, T0 + 2 * HOUR]) {
    s.run(start, FAIL);
    s.run(start + STEP, FAIL);
    s.run(start + 2 * STEP, OK);
  }
  // Одинокий невдалий запуск епізодом не є.
  s.run(T0 + 4 * HOUR, FAIL);
  s.run(T0 + 4 * HOUR + STEP, OK);
  assert.deepEqual(s.doc.months['2026-12'].episodes, 2);
  assert.deepEqual(s.texts(s.run(Date.UTC(2027, 0, 1, 8, 0), OK)), ['Сторож тренера працює. За грудень збоїв: 2.']);
});

test('K7 місячне під час простою: з дописом, епізод рахується в місяці початку', () => {
  const s = sim();
  // 31.12 23:55 за Києвом перша невдача, 01.01 00:00 тривога.
  const start = Date.UTC(2026, 11, 31, 21, 55);
  s.run(start, FAIL);
  s.run(start + STEP, FAIL);
  assert.equal(s.doc.months['2026-12'].episodes, 1);
  assert.equal(s.doc.months['2027-01'].episodes, 0);
  // 10:00 1-го числа: простій триває 10 год 5 хв, тож у тому самому запуску є і нагадування.
  const report = s.run(Date.UTC(2027, 0, 1, 8, 0), FAIL);
  assert.deepEqual(s.texts(report), [
    'Тренер SciSense досі не відповідає, уже 10 год (з 31.12 23:55).',
    'Сторож тренера працює. За грудень збоїв: 1. Зараз тренер не відповідає.',
  ]);
});

test('K7 місячне застрягло в черзі: допис про простій відповідає моменту надсилання', () => {
  // Звіт поставлено під час простою і не доставлено; тренер ожив: допису вже немає.
  const s = sim();
  const start = Date.UTC(2026, 11, 31, 21, 55);
  s.run(start, FAIL);
  s.run(start + STEP, FAIL);
  const stuck = s.run(Date.UTC(2027, 0, 1, 8, 0), FAIL, { deliver: false });
  assert.deepEqual(s.kinds(stuck), ['reminder', 'monthly']);
  const back = s.run(Date.UTC(2027, 0, 1, 8, 5), OK, { deliver: false });
  assert.deepEqual(s.texts(back), [
    'Сторож тренера працює. За грудень збоїв: 1.',
    'Тренер SciSense знову працює. Не відповідав з 31.12 23:55 до 10:05 (10 год 10 хв).',
  ]);

  // Навпаки: звіт поставлено при живому тренері, а до доставки тренер упав.
  const calm = sim();
  const first = calm.run(Date.UTC(2027, 0, 1, 8, 0), OK, { deliver: false });
  assert.deepEqual(calm.texts(first), ['Сторож тренера працює. За грудень збоїв: 0.']);
  const suspect = calm.run(Date.UTC(2027, 0, 1, 8, 5), FAIL, { deliver: false });
  assert.deepEqual(calm.texts(suspect), ['Сторож тренера працює. За грудень збоїв: 0.']);
  const down = calm.run(Date.UTC(2027, 0, 1, 8, 10), FAIL, { deliver: false });
  assert.deepEqual(calm.texts(down), [
    'Сторож тренера працює. За грудень збоїв: 0. Зараз тренер не відповідає.',
    'Тренер SciSense не відповідає з 10:05. (стан: HTTP 503, не JSON; тренер: таймаут)',
  ]);
});

test('K7 місячне: попереднього місяця немає, отже нічого; пропущений день 1-го не губить звіт', () => {
  const fresh = sim({ installed: false });
  assert.deepEqual(fresh.kinds(fresh.run(Date.UTC(2027, 0, 1, 10, 0), OK)), ['install']);
  assert.deepEqual(fresh.run(Date.UTC(2027, 0, 1, 10, 5), OK).outbox, []);

  const late = sim();
  late.run(Date.UTC(2026, 11, 31, 12, 0), OK);
  assert.deepEqual(late.texts(late.run(Date.UTC(2027, 0, 3, 13, 0), OK)), [
    'Сторож тренера працює. За грудень збоїв: 0.',
  ]);
});

test('K7b повторний і запізнілий запуск нічого не міняють', () => {
  const s = sim();
  s.run(T0, FAIL);
  const before = structuredClone(s.doc);
  for (const t of [T0, T0 - STEP, T0 - 10 * HOUR]) {
    const again = applyRun(s.doc, t, FAIL);
    assert.equal(again.duplicate, true);
    assert.deepEqual(again.outbox, []);
    assert.deepEqual(again.doc, before);
    assert.equal(again.summary.duplicate, true);
  }
  assert.deepEqual(s.kinds(s.run(T0 + STEP, FAIL)), ['alarm']);
});

test('K7b проміжок понад 6 хв рахується; «поспіль» не залежить від проміжку', () => {
  const s = sim();
  s.run(T0, OK);
  s.run(T0 + 6 * MIN, OK);
  assert.equal(s.doc.months['2026-12'].gaps, 0);
  s.run(T0 + 6 * MIN + 6 * MIN + 1, FAIL);
  assert.equal(s.doc.months['2026-12'].gaps, 1);
  const alarm = s.run(T0 + 50 * MIN, FAIL);
  assert.deepEqual(s.kinds(alarm), ['alarm']);
  assert.deepEqual(s.doc.months['2026-12'], {
    runs: 5, failedRuns: 2, episodes: 1, gaps: 2, restarts: 0, reported: false,
  });
});

test('стан: повний перелік полів і незмінність вхідного документа', () => {
  const doc = emptyDoc();
  assert.deepEqual(Object.keys(doc).sort(), [
    'failStreak', 'firstFailureAt', 'installedAt', 'lastRestartNoticeAt', 'lastRunAt', 'lastStartedAt',
    'months', 'nextId', 'outbox', 'phase', 'remindersSent', 'restartsUnreported', 'v',
  ]);
  const frozen = structuredClone(doc);
  const result = applyRun(doc, T0, FAIL);
  assert.deepEqual(doc, frozen);
  assert.notEqual(result.doc, doc);
  assert.deepEqual(Object.keys(result.doc.outbox[0]).sort(), [
    'attempts', 'createdAt', 'data', 'episode', 'id', 'kind', 'lastCode',
  ]);
});

test('стан: місяців зберігається не більше 13', () => {
  const s = sim();
  for (let month = 0; month < 20; month += 1) s.run(Date.UTC(2027, month, 15, 12, 0), OK);
  assert.equal(Object.keys(s.doc.months).length, 13);
  assert.equal(Object.keys(s.doc.months).sort()[0], '2027-08');
});
