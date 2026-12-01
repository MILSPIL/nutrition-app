// Stub: behaviour is specified by test/policy.test.js and implemented in the next commit.
export function emptyDoc() { return {}; }
export function applyRun(doc) { return { doc, outbox: [], duplicate: false, summary: {} }; }
export function ackResults(doc) { return doc; }
export function summaryLine() { return '{}'; }
