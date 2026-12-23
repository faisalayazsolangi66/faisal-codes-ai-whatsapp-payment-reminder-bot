// WhatsApp Payment Reminder Bot for Shops — zero-dependency Node.js
// Simulated WhatsApp Cloud API webhook shape; swap sendMessage() for the real API call.

const DAY = 86400000;
const startOfDay = (d) => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
const money = (n, cur = 'PKR') => `${cur} ${Number(n).toLocaleString('en-US')}`;

class ReminderBot {
  constructor({ shopName = 'Your Shop', currency = 'PKR' } = {}) {
    this.shopName = shopName; this.currency = currency;
    this.invoices = new Map(); this.optedOut = new Set(); this.sent = [];
  }
  addInvoice({ id, customer, phone, amount, dueDate }) {
    if (!id || !customer || !phone || !(amount > 0) || !dueDate) throw new Error('id, customer, phone, amount>0, dueDate required');
    if (this.invoices.has(id)) throw new Error(`duplicate invoice ${id}`);
    const inv = { id, customer, phone, amount, dueDate: new Date(dueDate), status: 'open', reminders: 0, snoozedUntil: null, lastSentKey: null };
    this.invoices.set(id, inv); return inv;
  }
  // Escalation ladder: -2d gentle heads-up, 0 due today, +3 firm, +7 final notice
  levelFor(inv, today = new Date()) {
    if (inv.status !== 'open' || this.optedOut.has(inv.phone)) return null;
    if (inv.snoozedUntil && startOfDay(today) < startOfDay(inv.snoozedUntil)) return null;
    const d = daysBetween(inv.dueDate, today); // >0 = overdue
    if (d === -2) return 'heads-up';
    if (d === 0) return 'due-today';
    if (d === 3) return 'overdue';
    if (d === 7) return 'final';
    return null;
  }
  messageFor(inv, level) {
    const amt = money(inv.amount, this.currency), due = inv.dueDate.toDateString();
    const tail = `\nReply PAID ${inv.id} if you've already paid, or STOP to opt out. — ${this.shopName}`;
    const body = {
      'heads-up': `Assalam o Alaikum ${inv.customer}, a friendly heads-up: invoice ${inv.id} of ${amt} is due on ${due}.`,
      'due-today': `Assalam o Alaikum ${inv.customer}, invoice ${inv.id} of ${amt} is due today (${due}). Please arrange payment when convenient.`,
      'overdue': `Assalam o Alaikum ${inv.customer}, invoice ${inv.id} of ${amt} was due on ${due} and is still open. Could you please clear it today?`,
      'final': `Assalam o Alaikum ${inv.customer}, final reminder: invoice ${inv.id} of ${amt} (due ${due}) is a week overdue. Please pay or reply so we can agree a date.`,
    }[level];
    return body + tail;
  }
  runDaily(today = new Date()) {
    const out = [];
    for (const inv of this.invoices.values()) {
      const level = this.levelFor(inv, today);
      if (!level) continue;
      const key = level + '@' + startOfDay(today).toISOString().slice(0,10);
      if (inv.lastSentKey === key) continue; // cron retry same day: never send twice
      inv.lastSentKey = key;
      const msg = { to: inv.phone, invoiceId: inv.id, level, text: this.messageFor(inv, level) };
      this.sent.push(msg); inv.reminders++; out.push(msg); // sendMessage(msg) in production
    }
    return out;
  }
  // Incoming WhatsApp text handler: "PAID INV-1" | "STOP" | "SNOOZE INV-1 3"
  handleReply(phone, text, today = new Date()) {
    const t = String(text).trim().toUpperCase();
    if (t === 'STOP') { this.optedOut.add(phone); return 'You are opted out of payment reminders.'; }
    let m = t.match(/^PAID\s+(\S+)$/);
    if (m) {
      const inv = this.invoices.get(m[1]);
      if (!inv || inv.phone !== phone) return 'We could not find that invoice for this number.';
      if (inv.status === 'paid') return `Invoice ${inv.id} was already marked paid. Thank you!`;
      inv.status = 'paid'; inv.paidAt = new Date(today);
      return `Thank you, ${inv.customer}! Invoice ${inv.id} (${money(inv.amount, this.currency)}) marked paid.`;
    }
    m = t.match(/^SNOOZE\s+(\S+)\s+(\d{1,2})$/);
    if (m) {
      const inv = this.invoices.get(m[1]);
      if (!inv || inv.phone !== phone) return 'We could not find that invoice for this number.';
      inv.snoozedUntil = new Date(startOfDay(today).getTime() + Number(m[2]) * DAY);
      return `Okay, we will remind you again after ${inv.snoozedUntil.toDateString()}.`;
    }
    return 'Reply PAID <invoice-id> when paid, SNOOZE <invoice-id> <days>, or STOP to opt out.';
  }
  summary(today = new Date()) {
    const s = { open: 0, paid: 0, overdue: 0, outstanding: 0, collected: 0 };
    for (const inv of this.invoices.values()) {
      if (inv.status === 'paid') { s.paid++; s.collected += inv.amount; }
      else { s.open++; s.outstanding += inv.amount; if (daysBetween(inv.dueDate, today) > 0) s.overdue++; }
    }
    return s;
  }
}
module.exports = { ReminderBot, money, daysBetween };
