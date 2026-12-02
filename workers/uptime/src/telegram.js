// The only Telegram call this Worker makes. The token belongs to the live trainer bot: this module
// must never read the bot's incoming updates or touch its webhook, or the trainer goes silent.
// Results carry a short label only; the address holds the token and is never returned or logged.
const PERMANENT = new Set([400, 401, 403, 404]);

export async function sendMessage({ fetch, token, chatId, text, timeoutSignal = ms => AbortSignal.timeout(ms) }) {
  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: timeoutSignal(10_000),
    });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return { ok: false, permanent: false, code: timedOut ? 'таймаут' : 'немає зʼєднання' };
  }
  let body;
  try { body = JSON.parse(await response.text()); } catch { body = undefined; }
  if (response.status === 200 && body?.ok === true) return { ok: true };
  if (response.status === 200) {
    return { ok: false, permanent: false, code: body === undefined ? 'HTTP 200, не JSON' : 'ok:false' };
  }
  return { ok: false, permanent: PERMANENT.has(response.status), code: `HTTP ${response.status}` };
}
