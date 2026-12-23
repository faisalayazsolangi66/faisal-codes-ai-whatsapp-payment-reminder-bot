// Honest simulated demo — no live WhatsApp number needed.
const { ReminderBot } = require('./reminders');
const bot = new ReminderBot({ shopName: 'Coding Solution 24' });
bot.addInvoice({ id:'INV-1', customer:'Ali', phone:'+923001111111', amount:15000, dueDate:'2026-12-25' });
bot.addInvoice({ id:'INV-2', customer:'Sara', phone:'+923002222222', amount:8000, dueDate:'2026-12-20' });
for (const day of ['2026-12-23','2026-12-25','2026-12-28']) {
  for (const m of bot.runDaily(new Date(day))) console.log(`[${day}] -> ${m.to} (${m.level})\n${m.text}\n`);
}
console.log('Ali replies:', bot.handleReply('+923001111111','PAID INV-1'));
console.log('Summary:', bot.summary(new Date('2026-12-28')));
