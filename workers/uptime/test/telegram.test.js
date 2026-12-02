import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { sendMessage } from '../src/telegram.js';
import { summaryLine } from '../src/policy.js';
import { json, html, timeoutError, fakeFetch } from './helpers.js';

const TOKEN = '1234567890:synthetic-token-for-tests-only';
const CHAT = '100200300'; // вигаданий номер чату

function send(handler) {
  const fetch = fakeFetch(handler);
  const timeouts = [];
  const result = sendMessage({
    fetch,
    token: TOKEN,
    chatId: CHAT,
    text: 'Тренер SciSense не відповідає з 14:00.',
    timeoutSignal: ms => { timeouts.push(ms); return AbortSignal.timeout(60_000); },
  });
  return { fetch, timeouts, result };
}

test('K3b надсилання: одна адреса sendMessage, POST JSON, таймаут 10 с', async () => {
  const s = send(() => json(200, { ok: true, result: { message_id: 1 } }));
  assert.deepEqual(await s.result, { ok: true });
  assert.equal(s.fetch.calls.length, 1);
  const [{ url, init }] = s.fetch.calls;
  assert.equal(url, `https://api.telegram.org/bot${TOKEN}/sendMessage`);
  assert.equal(init.method, 'POST');
  assert.equal(new Headers(init.headers).get('content-type'), 'application/json');
  assert.deepEqual(JSON.parse(init.body), { chat_id: CHAT, text: 'Тренер SciSense не відповідає з 14:00.' });
  assert.ok(init.signal instanceof AbortSignal);
  assert.deepEqual(s.timeouts, [10_000]);
});

test('K5 тимчасова відмова Telegram: не доставлено, не постійна', async () => {
  for (const [response, code] of [
    [() => json(500, { ok: false }), 'HTTP 500'],
    [() => json(429, { ok: false, parameters: { retry_after: 3 } }), 'HTTP 429'],
    [() => html(502), 'HTTP 502'],
    [() => json(200, { ok: false }), 'ok:false'],
    [() => html(200), 'HTTP 200, не JSON'],
  ]) {
    assert.deepEqual(await send(response).result, { ok: false, permanent: false, code });
  }
});

test('K5 постійна відмова Telegram: 400, 401, 403, 404', async () => {
  for (const status of [400, 401, 403, 404]) {
    assert.deepEqual(await send(() => json(status, { ok: false, description: 'Unauthorized' })).result, {
      ok: false, permanent: true, code: `HTTP ${status}`,
    });
  }
});

test('K5 таймаут і обрив мережі: результат не містить токена й адреси', async () => {
  const timeout = await send(() => timeoutError()).result;
  assert.deepEqual(timeout, { ok: false, permanent: false, code: 'таймаут' });
  const network = await send(url => new TypeError(`fetch failed: ${url}`)).result;
  assert.deepEqual(network, { ok: false, permanent: false, code: 'немає зʼєднання' });
  for (const result of [timeout, network]) {
    const text = JSON.stringify(result);
    assert.equal(text.includes(TOKEN), false);
    assert.equal(text.includes('api.telegram.org'), false);
  }
});

test('K5 журнальний рядок: без токена, без адрес, лише стан', () => {
  const line = summaryLine({
    t: Date.UTC(2026, 11, 10, 12, 0),
    run: { ok: false, last: { health: { ok: false, code: 'HTTP 503, не JSON' }, state: { ok: false, code: 'таймаут' } } },
    summary: { phase: 'down', failStreak: 2, queued: 1, duplicate: false },
    sent: 0,
    secrets: true,
    results: [{ id: 3, ok: false, permanent: true, code: 'HTTP 401' }],
  });
  const parsed = JSON.parse(line);
  assert.deepEqual(parsed, {
    t: Date.UTC(2026, 11, 10, 12, 0),
    ok: false,
    health: 'HTTP 503, не JSON',
    state: 'таймаут',
    phase: 'down',
    failStreak: 2,
    duplicate: false,
    queued: 1,
    sent: 0,
    secrets: true,
    telegram: ['HTTP 401'],
  });
  assert.equal(/https?:|telegram\.org|bot\d/.test(line), false);
});

test('K3b джерела: у коді сторожа немає методів читання бота і чужих адрес Telegram', async () => {
  const directory = new URL('../src/', import.meta.url);
  const files = (await readdir(directory)).filter(name => name.endsWith('.js'));
  assert.deepEqual(files.sort(), ['index.js', 'policy.js', 'probe.js', 'telegram.js']);
  const forbidden = ['get' + 'Updates', 'set' + 'Webhook', 'delete' + 'Webhook', 'get' + 'Me', 'get' + 'Chat'];
  let telegramMentions = 0;
  for (const name of files) {
    const source = await readFile(new URL(name, directory), 'utf8');
    for (const word of forbidden) assert.equal(source.includes(word), false, `${name}: ${word}`);
    const mentions = source.match(/api\.telegram\.org[^'"`\s]*/g) ?? [];
    telegramMentions += mentions.length;
    for (const mention of mentions) {
      assert.equal(name, 'telegram.js', `адреса Telegram поза telegram.js: ${name}`);
      assert.match(mention, /\/sendMessage$/);
    }
  }
  assert.equal(telegramMentions, 1);
});
