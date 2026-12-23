# WhatsApp Payment Reminder Bot for Shops

Polite, escalating WhatsApp reminders for due invoices — built in the Faisal Codes AI video "Build a WhatsApp Payment Reminder Bot with Claude Code + Node.js". Zero-dependency Node.js (Node 18+).

## What it does
- Escalation ladder per invoice: **heads-up** 2 days before due, **due-today**, **overdue** at +3 days, **final notice** at +7 days.
- Customers reply `PAID INV-1` to mark paid (only from the invoice's own number), `SNOOZE INV-1 3` to pause, `STOP` to opt out.
- Running the daily job twice never sends the same reminder twice (cron-retry guard).
- Summary: open / paid / overdue / outstanding / collected for a dashboard.

## Run it
```bash
npm test        # 9 tests
npm run demo    # simulated conversation, no WhatsApp number needed
npm start       # dashboard at http://localhost:3000
```
Try the simulated webhook:
```bash
curl -X POST localhost:3000/simulate -H 'Content-Type: application/json' -d '{"action":"runDaily"}'
curl -X POST localhost:3000/simulate -H 'Content-Type: application/json' -d '{"phone":"+923001111111","text":"PAID INV-1"}'
curl localhost:3000/api/stats
```

## Going live (honest limits)
The demo uses a **simulated webhook** — no live WhatsApp number was connected during recording. The server already speaks the Meta Cloud API webhook shape (`GET /webhook` verify challenge, `POST /webhook` message receiver). To go live: create a Meta app, add the WhatsApp product, set the values in `.env.example` as environment variables (never commit secrets), point Meta's webhook at your public HTTPS `/webhook`, schedule `runDaily()` once a day, and replace the simulated send with a real WhatsApp Cloud API `sendMessage` call. Note Meta's 24-hour customer-service window and template-message rules for business-initiated messages, and check current per-conversation pricing for your country before quoting clients. Add a database before real customers — state is in-memory here.

## Real bug caught while building
Verification found the daily job would send the same reminder twice if a cron retry ran it again the same day. Fixed with a per-invoice last-sent key (`level@date`) plus a regression test — now 9/9 tests pass.

MIT license. Built by Faisal Ayaz Solangi / Coding Solution 24 — https://www.codingsolution24.com
