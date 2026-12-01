// Stub: the binding between the schedule, the checks and the stored state comes in the next commit.
import { DurableObject } from 'cloudflare:workers';
import './probe.js';
import './policy.js';
import './telegram.js';

export class UptimeState extends DurableObject {
  async apply() { return { outbox: [], summary: {} }; }
  async ack() {}
}

export default {
  async scheduled() {},
};
