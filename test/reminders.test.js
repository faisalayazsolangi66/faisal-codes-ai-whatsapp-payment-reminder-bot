const { test } = require('node:test');
const assert = require('node:assert');
const { ReminderBot } = require('../reminders');
const shop = () => { const b = new ReminderBot({ shopName: 'Coding Solution 24' });
  b.addInvoice({ id: 'INV-1', customer: 'Ali', phone: '+923001111111', amount: 15000, dueDate: '2026-12-25' }); return b; };

test('heads-up fires 2 days before due, not on other days', () => {
  const b = shop();
  assert.equal(b.runDaily(new Date('2026-12-22')).length, 0);
  const out = b.runDaily(new Date('2026-12-23'));
  assert.equal(out.length, 1); assert.equal(out[0].level, 'heads-up');
  assert.match(out[0].text, /PKR 15,000/);
});
test('due-today, overdue and final escalation levels', () => {
  const b = shop();
  assert.equal(b.runDaily(new Date('2026-12-25'))[0].level, 'due-today');
  assert.equal(b.runDaily(new Date('2026-12-28'))[0].level, 'overdue');
  assert.equal(b.runDaily(new Date('2027-01-01'))[0].level, 'final');
});
test('PAID reply marks paid and stops reminders', () => {
  const b = shop();
  assert.match(b.handleReply('+923001111111', 'paid inv-1'), /marked paid/);
  assert.equal(b.runDaily(new Date('2026-12-25')).length, 0);
  assert.match(b.handleReply('+923001111111', 'PAID INV-1'), /already marked paid/);
});
test('PAID from a different number is rejected', () => {
  const b = shop();
  assert.match(b.handleReply('+923009999999', 'PAID INV-1'), /could not find/);
  assert.equal(b.summary().open, 1);
});
test('STOP opts the customer out', () => {
  const b = shop(); b.handleReply('+923001111111', 'STOP');
  assert.equal(b.runDaily(new Date('2026-12-25')).length, 0);
});
test('SNOOZE pauses reminders until the date passes', () => {
  const b = shop();
  b.handleReply('+923001111111', 'SNOOZE INV-1 5', new Date('2026-12-23'));
  assert.equal(b.runDaily(new Date('2026-12-25')).length, 0);
  assert.equal(b.runDaily(new Date('2026-12-28')).length, 1); // overdue level after snooze
});
test('summary totals outstanding, overdue and collected', () => {
  const b = shop();
  b.addInvoice({ id: 'INV-2', customer: 'Sara', phone: '+923002222222', amount: 8000, dueDate: '2026-12-20' });
  b.handleReply('+923002222222', 'PAID INV-2');
  assert.deepEqual(b.summary(new Date('2026-12-26')), { open: 1, paid: 1, overdue: 1, outstanding: 15000, collected: 8000 });
});
test('duplicate invoice id is rejected', () => {
  const b = shop();
  assert.throws(() => b.addInvoice({ id: 'INV-1', customer: 'X', phone: '+1', amount: 1, dueDate: '2026-12-25' }), /duplicate/);
});

test('running the daily job twice never sends the same reminder twice', () => {
  const b = shop();
  assert.equal(b.runDaily(new Date('2026-12-25')).length, 1);
  assert.equal(b.runDaily(new Date('2026-12-25')).length, 0); // cron retry
});
