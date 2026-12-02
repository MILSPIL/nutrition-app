// Shared fakes for the uptime Worker tests. No network, no real clock.
export const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export const html = (status = 200) =>
  new Response('<!doctype html><html lang="uk"><head></head><body></body></html>', {
    status,
    headers: { 'content-type': 'text/html' },
  });

export const redirect = () => new Response(null, { status: 302, headers: { location: '/elsewhere' } });

export const timeoutError = () => new DOMException('The operation timed out.', 'TimeoutError');

// handler(url, init, callNumber) returns a Response or an Error to throw.
export function fakeFetch(handler) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const result = await handler(String(url), init, calls.length);
    if (result instanceof Error) throw result;
    return result;
  };
  fn.calls = calls;
  return fn;
}

export function recorder() {
  const values = [];
  const fn = value => { values.push(value); return fn.result?.(value); };
  fn.values = values;
  return fn;
}
