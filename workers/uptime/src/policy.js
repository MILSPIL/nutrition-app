// State machine and message texts of the trainer watchdog. Pure: no clock, no network, no storage.
// The clock is the scheduled time of the run (`t`, epoch ms). The whole state is one small document.
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const GAP = 6 * MINUTE;            // a schedule slot was skipped when runs are further apart than this
const REMINDER_EVERY = 6 * HOUR;
const OUTBOX_TTL = 24 * HOUR;
const OUTBOX_LIMIT = 5;
const MONTHS_KEPT = 13;
// Stage 2: the server's nightly unattended-upgrades run starts at 03:00 UTC and needrestart restarts
// the trainer within seconds (9.12, 10.12, 13.12.2026). A restart whose process started in this window,
// after a run that was fine, is expected and stays quiet. UTC, as the server's timer.
const NIGHT_FROM = 2 * 60 + 55; // 02:55 UTC, minutes of the day
const NIGHT_TO = 3 * 60 + 30;   // 03:30 UTC, exclusive
const inNightWindow = t => {
  const d = new Date(t);
  const minute = d.getUTCHours() * 60 + d.getUTCMinutes();
  return minute >= NIGHT_FROM && minute < NIGHT_TO;
};
const MONTH_NAMES = [
  'січень', 'лютий', 'березень', 'квітень', 'травень', 'червень',
  'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень',
];

export function emptyDoc() {
  return {
    v: 1,
    lastRunAt: 0,
    phase: 'ok',               // ok -> suspect (1 failed run) -> down (2 in a row)
    failStreak: 0,
    firstFailureAt: null,      // start of the current episode; also its identity in the outbox
    remindersSent: 0,
    installedAt: 0,
    lastStartedAt: null,       // stage 2: process start time reported by the API
    lastRestartNoticeAt: null, // stage 2
    restartsUnreported: 0,     // stage 2: restarts held back by the hourly limit
    months: {},                // 'YYYY-MM' in Kyiv time -> counters
    outbox: [],                // undelivered messages, oldest first
    nextId: 1,
  };
}

let formatter;
function kyiv(t) {
  formatter ??= new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Kyiv', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
  const parts = {};
  for (const { type, value } of formatter.formatToParts(new Date(t))) if (type !== 'literal') parts[type] = value;
  return parts;
}

// 1 раз, 2-4 рази, 5+ разів (11-14 разів).
function times(n) {
  const d = n % 10, dd = n % 100;
  if (d === 1 && dd !== 11) return 'раз';
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return 'рази';
  return 'разів';
}

const monthKey = t => { const p = kyiv(t); return `${p.year}-${p.month}`; };

function previousMonthKey(key) {
  const [year, month] = key.split('-').map(Number);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
}

// Time of day; with the date when the event fell on another Kyiv day than the moment of sending.
function stamp(t, sentAt) {
  const p = kyiv(t);
  const now = kyiv(sentAt);
  const time = `${p.hour}:${p.minute}`;
  return p.year === now.year && p.month === now.month && p.day === now.day ? time : `${p.day}.${p.month} ${time}`;
}

function duration(ms) {
  const minutes = Math.round(ms / MINUTE);
  return minutes <= 120 ? `${minutes} хв` : `${Math.floor(minutes / 60)} год ${minutes % 60} хв`;
}

// A text is composed when the queue is handed out for sending, not when the message is queued:
// a message that waited for Telegram must still be true at the moment it is sent.
// `m` is a queue entry, `now` the run that sends it, `phase` the trainer's state in that run.
const TEXT = {
  install: () =>
    'Сторож тренера SciSense запущено. Перевіряю раз на 5 хв і напишу сюди, якщо тренер не відповідатиме.',
  alarm: (m, now) =>
    `Тренер SciSense не відповідає з ${stamp(m.episode, now)}. (стан: ${m.data.health}; тренер: ${m.data.state})`,
  reminder: (m, now) =>
    `Тренер SciSense досі не відповідає, уже ${Math.floor((now - m.episode) / HOUR)} год (з ${stamp(m.episode, now)}).`,
  // The outage ended in the run that queued the message (`createdAt`), whenever it gets delivered.
  recovery: (m, now) =>
    `Тренер SciSense знову працює. Не відповідав з ${stamp(m.episode, now)} до ${stamp(m.createdAt, now)}`
    + ` (${duration(m.createdAt - m.episode)}).`,
  restart: (m, now) => (m.data.count > 1
    ? `Тренер SciSense перезапускався ${m.data.count} ${times(m.data.count)} після попереднього повідомлення, востаннє о ${stamp(m.data.at, now)}, і працює.`
    : `Тренер SciSense перезапускався о ${stamp(m.data.at, now)} і працює.`),
  monthly: (m, now, phase) =>
    `Сторож тренера працює. За ${MONTH_NAMES[Number(m.data.month.slice(5)) - 1]} збоїв: ${m.data.episodes}.`
    + (phase === 'down' ? ' Зараз тренер не відповідає.' : ''),
};

const summarize = (doc, duplicate) => ({
  phase: doc.phase, failStreak: doc.failStreak, queued: doc.outbox.length, duplicate,
});

const render = (doc, now, prefix) =>
  doc.outbox.map(m => ({ id: m.id, kind: m.kind, text: prefix + TEXT[m.kind](m, now, doc.phase) }));

// Apply one finished run. Returns a new document and the messages waiting for delivery.
// `run` is { ok, last: { health: { ok, code }, state: { ok, code } } }.
export function applyRun(current, t, run, { prefix = '' } = {}) {
  // 1. A repeated or late slot changes nothing and sends nothing.
  if (!(t > current.lastRunAt)) {
    return { doc: current, outbox: [], duplicate: true, summary: summarize(current, true) };
  }
  const doc = structuredClone(current);
  // A document saved by stage 1 has no stage 2 fields: undefined would never equal null.
  doc.lastStartedAt ??= null;
  doc.lastRestartNoticeAt ??= null;
  doc.restartsUnreported ??= 0;
  // A queue entry keeps facts, not a finished text: `episode` is the first failure of its outage,
  // `data` whatever else the text needs (see TEXT).
  const queue = (kind, episode = null, data = null) => {
    doc.outbox.push({ id: doc.nextId, kind, episode, data, createdAt: t, attempts: 0, lastCode: null });
    doc.nextId += 1;
  };
  const month = key => (doc.months[key] ??= {
    runs: 0, failedRuns: 0, episodes: 0, gaps: 0, restarts: 0, reported: false,
  });
  const dropUnsent = (kinds, episode) => {
    doc.outbox = doc.outbox.filter(m => !(kinds.includes(m.kind) && m.episode === episode));
  };

  // 2. The very first run announces the watchdog once.
  if (!doc.installedAt) {
    doc.installedAt = t;
    queue('install');
  }

  // 3. Counters of the current Kyiv month.
  const thisMonth = monthKey(t);
  const counters = month(thisMonth);
  counters.restarts ??= 0; // a month opened by stage 1
  if (doc.lastRunAt && t - doc.lastRunAt > GAP) counters.gaps += 1;
  counters.runs += 1;
  if (!run.ok) counters.failedRuns += 1;

  const priorPhase = doc.phase;
  if (run.ok) {
    // 4. Recovery replaces whatever of this episode was not delivered yet.
    if (doc.phase === 'down') {
      const since = doc.firstFailureAt;
      dropUnsent(['alarm', 'reminder'], since);
      queue('recovery', since);
    }
    doc.phase = 'ok';
    doc.failStreak = 0;
    doc.firstFailureAt = null;
    doc.remindersSent = 0;
  } else {
    // 5. "In a row" means consecutive processed runs, whatever the distance between them.
    doc.failStreak += 1;
    if (doc.phase === 'ok') {
      doc.phase = 'suspect';
      doc.firstFailureAt = t;
    } else if (doc.phase === 'suspect') {
      doc.phase = 'down';
      doc.remindersSent = 0;
      month(monthKey(doc.firstFailureAt)).episodes += 1;
      queue('alarm', doc.firstFailureAt, { health: run.last.health.code, state: run.last.state.code });
    } else {
      const due = Math.floor((t - doc.firstFailureAt) / REMINDER_EVERY);
      if (due > doc.remindersSent) {
        dropUnsent(['reminder'], doc.firstFailureAt);
        queue('reminder', doc.firstFailureAt);
        doc.remindersSent = due;
      }
    }
  }

  // 5a. Stage 2: a new process start time means the trainer restarted. The first value only is
  // remembered; an outage already told by `recovery` gets no second message; the nightly window
  // after a fine run is quiet and does not use up the hourly limit.
  const startedAt = run.ok && Number.isFinite(run.startedAt) ? run.startedAt : null;
  if (startedAt !== null) {
    if (doc.lastStartedAt !== null && startedAt !== doc.lastStartedAt) {
      counters.restarts += 1;
      const quiet = priorPhase === 'ok' && inNightWindow(startedAt);
      const hourly = doc.lastRestartNoticeAt === null || t - doc.lastRestartNoticeAt >= HOUR;
      if (priorPhase !== 'down' && !quiet) {
        doc.restartsUnreported += 1;
        if (hourly) {
          queue('restart', null, { at: startedAt, count: doc.restartsUnreported });
          doc.lastRestartNoticeAt = t;
          doc.restartsUnreported = 0;
        }
      }
    }
    doc.lastStartedAt = startedAt;
  }

  // 6. Once a month, from 10:00 Kyiv time on the 1st: a sign of life with last month's episodes.
  const now = kyiv(t);
  if (Number(now.day) > 1 || Number(now.hour) >= 10) {
    const key = previousMonthKey(thisMonth);
    const previous = doc.months[key];
    if (previous && !previous.reported) {
      previous.reported = true;
      queue('monthly', null, { month: key, episodes: previous.episodes });
    }
  }

  // 7. Bookkeeping: stale messages go, the queue and the month list stay small.
  doc.lastRunAt = t;
  doc.outbox = doc.outbox.filter(m => t - m.createdAt <= OUTBOX_TTL).slice(-OUTBOX_LIMIT);
  for (const key of Object.keys(doc.months).sort().slice(0, -MONTHS_KEPT)) delete doc.months[key];

  return { doc, outbox: render(doc, t, prefix), duplicate: false, summary: summarize(doc, false) };
}

// Record delivery results: [{ id, ok, permanent?, code? }]. Delivered messages leave the queue;
// refused ones stay (until the 24 h limit) so that a fixed token flushes them without help.
export function ackResults(current, results) {
  const byId = new Map(results.map(r => [r.id, r]));
  if (!current.outbox.some(m => byId.has(m.id))) return current;
  const doc = structuredClone(current);
  doc.outbox = doc.outbox.filter(m => !byId.get(m.id)?.ok);
  for (const m of doc.outbox) {
    const result = byId.get(m.id);
    if (result) {
      m.attempts += 1;
      m.lastCode = result.code ?? null;
    }
  }
  return doc;
}

// One log line per run. Labels and counters only: no address, no token, no message text.
export function summaryLine({ t, run, summary, sent, secrets, results = [] }) {
  return JSON.stringify({
    t,
    ok: run.ok,
    health: run.last.health.code,
    state: run.last.state.code,
    phase: summary.phase,
    failStreak: summary.failStreak,
    duplicate: summary.duplicate,
    queued: summary.queued,
    sent,
    secrets,
    telegram: results.filter(r => !r.ok).map(r => r.code),
  });
}
