// One uptime check of the trainer API. Pure: every effect (fetch, pause, timeout) is passed in.
// Result codes are short human labels; they never contain an address.
const OK = Object.freeze({ ok: true, code: 'ок' });
const failed = code => ({ ok: false, code });

async function readJson(response) {
  try {
    const value = JSON.parse(await response.text());
    return value !== null && typeof value === 'object' ? value : undefined;
  } catch {
    return undefined;
  }
}

const label = (response, body) => `HTTP ${response.status}${body === undefined ? ', не JSON' : ''}`;

// GET /meal-api/health: alive means 200 with JSON { ok: true }.
// Stage 2: `startedAt` (process start, ISO UTC) is kept as epoch ms only when it is a full ISO time.
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const startedAtOf = value => (typeof value === 'string' && ISO.test(value) && Number.isFinite(Date.parse(value))
  ? Date.parse(value) : null);

export async function classifyHealth(response) {
  const body = await readJson(response);
  if (response.status === 200 && body?.ok === true) {
    const startedAt = startedAtOf(body.startedAt);
    return startedAt === null ? { ...OK } : { ...OK, startedAt };
  }
  if (response.status === 200 && body !== undefined) return failed('ok:false');
  return failed(label(response, body));
}

// GET /meal-api/trainer/state without a token: a live trainer refuses with 401 (or 429 when both
// request slots are busy) and a JSON error code. A disabled trainer answers 404, a dead API answers
// with the proxy's HTML page; both are failures.
export async function classifyState(response) {
  const body = await readJson(response);
  if ((response.status === 401 || response.status === 429) && typeof body?.error === 'string') return { ...OK };
  return failed(label(response, body));
}

async function request({ fetch, timeoutSignal, url, origin, timeoutMs, classify }) {
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Origin: origin, Accept: 'application/json' },
      redirect: 'manual',
      signal: timeoutSignal(timeoutMs),
    });
    return await classify(response);
  } catch (error) {
    // Never keep the error text: it may quote the address.
    return failed(error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'таймаут' : 'немає зʼєднання');
  }
}

async function attempt(options) {
  const { base, t } = options;
  const [health, state] = await Promise.all([
    request({ ...options, url: `${base}/meal-api/health?t=${t}`, classify: classifyHealth }),
    request({ ...options, url: `${base}/meal-api/trainer/state?t=${t}`, classify: classifyState }),
  ]);
  return { health, state };
}

// A run succeeds when one attempt has both requests alive. One retry after a pause.
export async function runCheck({
  fetch,
  sleep,
  timeoutSignal = ms => AbortSignal.timeout(ms),
  base,
  origin,
  t,
  timeoutMs = 30_000,
  pauseMs = 20_000,
}) {
  const options = { fetch, timeoutSignal, base, origin, t, timeoutMs };
  const alive = result => result.health.ok && result.state.ok;
  const attempts = [await attempt(options)];
  if (!alive(attempts[0])) {
    await sleep(pauseMs);
    attempts.push(await attempt(options));
  }
  const last = attempts.at(-1);
  const ok = alive(last);
  return { ok, attempts, last, startedAt: ok ? (last.health.startedAt ?? null) : null };
}
