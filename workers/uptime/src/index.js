// SciSense trainer watchdog. Every 5 minutes: check the trainer API from outside, keep the outcome
// in a Durable Object, tell the owner in Telegram when the trainer stops answering and when it is back.
// No fetch handler: this Worker has no public address.
import { DurableObject } from 'cloudflare:workers';
import { runCheck } from './probe.js';
import { applyRun, ackResults, emptyDoc, summaryLine } from './policy.js';
import { sendMessage } from './telegram.js';

const KEY = 'doc';

// Holds the state document. Both methods only touch storage, so each call is atomic.
export class UptimeState extends DurableObject {
  async apply(t, run, prefix) {
    const current = (await this.ctx.storage.get(KEY)) ?? emptyDoc();
    const result = applyRun(current, t, run, { prefix });
    if (!result.duplicate) await this.ctx.storage.put(KEY, result.doc);
    return { outbox: result.outbox, summary: result.summary };
  }

  async ack(results) {
    const current = await this.ctx.storage.get(KEY);
    if (!current) return;
    const next = ackResults(current, results);
    if (next !== current) await this.ctx.storage.put(KEY, next);
  }
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export default {
  async scheduled(controller, env) {
    const t = controller.scheduledTime;
    const pause = Number(env.PAUSE_MS);
    const run = await runCheck({
      fetch,
      sleep,
      base: env.TARGET_BASE,
      origin: env.TARGET_ORIGIN,
      t,
      pauseMs: Number.isFinite(pause) && env.PAUSE_MS !== undefined && env.PAUSE_MS !== '' ? pause : 20_000,
    });

    const state = env.UPTIME_STATE.get(env.UPTIME_STATE.idFromName('main'));
    const { outbox, summary } = await state.apply(t, { ok: run.ok, last: run.last, startedAt: run.startedAt }, env.MESSAGE_PREFIX ?? '');

    // Without secrets (the window between deploy and `wrangler secret put`) the queue just waits.
    const secrets = Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);
    const results = [];
    if (secrets) {
      for (const message of outbox) {
        const result = await sendMessage({
          fetch, token: env.TELEGRAM_BOT_TOKEN, chatId: env.TELEGRAM_CHAT_ID, text: message.text,
        });
        results.push({ id: message.id, ...result });
        // Keep the order: after a refusal the rest waits for the next run.
        if (!result.ok) break;
      }
      if (results.length) await state.ack(results);
    }

    console.log(summaryLine({ t, run, summary, sent: results.filter(r => r.ok).length, secrets, results }));
  },
};
