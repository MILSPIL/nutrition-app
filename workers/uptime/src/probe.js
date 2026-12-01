// Stub: behaviour is specified by test/probe.test.js and implemented in the next commit.
export async function classifyHealth() { return { ok: false, code: '' }; }
export async function classifyState() { return { ok: false, code: '' }; }
export async function runCheck() {
  const none = { ok: false, code: '' };
  return { ok: false, attempts: [], last: { health: none, state: none } };
}
