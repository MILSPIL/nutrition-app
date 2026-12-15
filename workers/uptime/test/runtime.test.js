import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare, Response, Log, LogLevel, convertV4MiniflareOptions } from 'miniflare';

// Real workerd: the schedule handler, the SQLite-backed Durable Object and Intl with Europe/Kyiv.
// Every outbound request lands in outbound(); nothing reaches the network.
const TOKEN = '1234567890:synthetic-token-for-tests-only';
const CHAT = '100200300'; // вигаданий номер чату
const BASE = 'https://trainer.test';
const STEP = 300_000;
const ROOT = fileURLToPath(new URL('..', import.meta.url));
// 10.12.2026 12:00 UTC = 14:00 у Києві.
const T0 = Date.UTC(2026, 11, 10, 12, 0);

function world() {
  const w = { trainer: 'down', telegram: 'ok', requests: [], logs: '' };
  w.outbound = async request => {
    const url = new URL(request.url);
    const body = request.method === 'POST' ? await request.text() : '';
    w.requests.push({
      url: request.url, host: url.host, path: url.pathname, method: request.method,
      origin: request.headers.get('origin'), body,
    });
    if (url.host === 'trainer.test') {
      if (w.trainer === 'down') {
        return new Response('<!doctype html><html></html>', { status: 503, headers: { 'content-type': 'text/html' } });
      }
      return url.pathname === '/meal-api/health'
        ? Response.json({ ok: true, inferenceEnabled: true, ...(w.startedAt ? { startedAt: w.startedAt } : {}) })
        : Response.json({ error: 'unauthorized' }, { status: 401 });
    }
    if (url.host === 'api.telegram.org') {
      return w.telegram === 'ok'
        ? Response.json({ ok: true, result: { message_id: 1 } })
        : Response.json({ ok: false, description: 'Internal' }, { status: 500 });
    }
    return new Response('unexpected host', { status: 599 });
  };
  w.sent = () => w.requests.filter(r => r.host === 'api.telegram.org').map(r => JSON.parse(r.body).text);
  w.probes = () => w.requests.filter(r => r.host === 'trainer.test');
  w.start = (directory, { secrets = true } = {}) => new Miniflare(convertV4MiniflareOptions({
    // Explicit module list: Miniflare does not follow relative imports from a script path.
    modulesRoot: ROOT,
    modules: ['index.js', 'probe.js', 'policy.js', 'telegram.js'].map(name => ({
      type: 'ESModule', path: join(ROOT, 'src', name),
    })),
    compatibilityDate: '2026-10-19',
    host: '127.0.0.1', port: 0,
    log: new Log(LogLevel.ERROR), cf: false, telemetry: { enabled: false },
    bindings: {
      TARGET_BASE: BASE, TARGET_ORIGIN: 'https://ntzg.pp.ua', MESSAGE_PREFIX: '', PAUSE_MS: '0',
      ...(secrets ? { TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: CHAT } : {}),
    },
    durableObjects: { UPTIME_STATE: { className: 'UptimeState', useSQLite: true } },
    resourcePersistencePath: directory,
    outboundService: w.outbound,
    handleStructuredLogs(entry) { w.logs += `${entry.message}\n`; },
  }));
  return w;
}

async function tick(mf, t) {
  const worker = await mf.getWorker();
  const result = await worker.scheduled({ scheduledTime: new Date(t), cron: '*/5 * * * *' });
  assert.equal(result.outcome, 'ok');
}

async function withDirectory(body) {
  const directory = await mkdtemp(join(tmpdir(), 'scisense-uptime-'));
  try { await body(directory); } finally { await rm(directory, { recursive: true, force: true }); }
}

test('K7e workerd: запуск за розкладом, стан переживає перезапуск, час за Києвом', async () => {
  await withDirectory(async directory => {
    const w = world();
    let mf;
    try {
      mf = w.start(directory);
      await tick(mf, T0);
      // Невдала перша спроба, повтор без паузи (PAUSE_MS=0): 4 запити до тренера і «запущено».
      assert.equal(w.probes().length, 4);
      assert.deepEqual([...new Set(w.probes().map(r => r.path))].sort(), ['/meal-api/health', '/meal-api/trainer/state']);
      assert.deepEqual([...new Set(w.probes().map(r => r.origin))], ['https://ntzg.pp.ua']);
      assert.deepEqual(w.sent(), [
        'Сторож тренера SciSense запущено. Перевіряю раз на 5 хв і напишу сюди, якщо тренер не відповідатиме.',
      ]);
      await mf.dispose();

      mf = w.start(directory);
      await tick(mf, T0 + STEP);
      assert.equal(w.sent().length, 2);
      assert.equal(w.sent()[1], 'Тренер SciSense не відповідає з 14:00. (стан: HTTP 503, не JSON; тренер: HTTP 503, не JSON)');

      // Повтор того самого слоту: перевірка йде, нового повідомлення немає.
      await tick(mf, T0 + STEP);
      assert.equal(w.sent().length, 2);

      w.trainer = 'up';
      await tick(mf, T0 + 2 * STEP);
      assert.equal(w.sent()[2], 'Тренер SciSense знову працює. Не відповідав з 14:00 до 14:10 (10 хв).');
      assert.equal(w.probes().length, 4 + 4 + 4 + 2);

      const telegram = w.requests.filter(r => r.host === 'api.telegram.org');
      assert.deepEqual([...new Set(telegram.map(r => r.url))], [`https://api.telegram.org/bot${TOKEN}/sendMessage`]);
      assert.deepEqual([...new Set(telegram.map(r => JSON.parse(r.body).chat_id))], [CHAT]);
      assert.deepEqual([...new Set(w.requests.map(r => r.host))].sort(), ['api.telegram.org', 'trainer.test']);

      // Журнал Worker: по рядку на запуск, без токена й адрес.
      await mf.dispose();
      mf = undefined;
      const lines = w.logs.split('\n').filter(line => line.trim().startsWith('{'));
      assert.equal(lines.length, 4);
      assert.deepEqual(lines.map(line => JSON.parse(line).phase), ['suspect', 'down', 'down', 'ok']);
      assert.equal(w.logs.includes(TOKEN), false);
      assert.equal(/telegram\.org|trainer\.test/.test(w.logs), false);
    } finally {
      await mf?.dispose();
    }
  });
});

test('K7c workerd без секретів: у Telegram нічого не йде, черга ціла; із секретами йде', async () => {
  await withDirectory(async directory => {
    const w = world();
    let mf;
    try {
      mf = w.start(directory, { secrets: false });
      await tick(mf, T0);
      await tick(mf, T0 + STEP);
      assert.equal(w.probes().length, 8);
      assert.deepEqual(w.sent(), []);
      await mf.dispose();

      mf = w.start(directory);
      await tick(mf, T0 + 2 * STEP);
      assert.deepEqual(w.sent(), [
        'Сторож тренера SciSense запущено. Перевіряю раз на 5 хв і напишу сюди, якщо тренер не відповідатиме.',
        'Тренер SciSense не відповідає з 14:00. (стан: HTTP 503, не JSON; тренер: HTTP 503, не JSON)',
      ]);
      await tick(mf, T0 + 3 * STEP);
      assert.equal(w.sent().length, 2);
      await mf.dispose();
      mf = undefined;
      assert.match(w.logs, /"secrets":false/);
    } finally {
      await mf?.dispose();
    }
  });
});

test('K5 workerd: Telegram відмовив, порядок зберігається, після відновлення доставлено без дубля', async () => {
  await withDirectory(async directory => {
    const w = world();
    let mf;
    try {
      mf = w.start(directory);
      w.telegram = 'broken';
      await tick(mf, T0);
      await tick(mf, T0 + STEP);
      // Перше повідомлення не пройшло: друге того ж запуску не надсилається, щоб не міняти порядок.
      assert.equal(w.sent().length, 2);
      assert.deepEqual([...new Set(w.sent())], [
        'Сторож тренера SciSense запущено. Перевіряю раз на 5 хв і напишу сюди, якщо тренер не відповідатиме.',
      ]);
      w.telegram = 'ok';
      await tick(mf, T0 + 2 * STEP);
      assert.deepEqual(w.sent().slice(2), [
        'Сторож тренера SciSense запущено. Перевіряю раз на 5 хв і напишу сюди, якщо тренер не відповідатиме.',
        'Тренер SciSense не відповідає з 14:00. (стан: HTTP 503, не JSON; тренер: HTTP 503, не JSON)',
      ]);
      await tick(mf, T0 + 3 * STEP);
      assert.equal(w.sent().length, 4);
    } finally {
      await mf?.dispose();
    }
  });
});

test('K17 workerd: новий startedAt дає «перезапускався», перший лише запамʼятовується', async () => {
  await withDirectory(async directory => {
    const w = world();
    w.trainer = 'up';
    w.startedAt = '2026-12-10T11:00:00.000Z';
    const mf = w.start(directory);
    try {
      await tick(mf, T0);
      assert.deepEqual(w.sent().length, 1); // лише «запущено»
      w.startedAt = '2026-12-10T12:02:00.000Z';
      await tick(mf, T0 + STEP);
      assert.equal(w.sent()[1], 'Тренер SciSense перезапускався о 14:02 і працює.');
      await tick(mf, T0 + 2 * STEP);
      assert.equal(w.sent().length, 2);
    } finally { await mf.dispose(); }
  });
});
