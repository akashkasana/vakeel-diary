# ⚖️ Vakeel Diary — वकील डायरी

**A free, offline-first, Hindi + English case diary for Indian advocates.**
**भारतीय वकीलों के लिए मुफ़्त, ऑफ़लाइन चलने वाली केस डायरी।**

No account. No server. No tracking. Your case data stays in your own phone's browser.

## Why

District-court and junior advocates across India still track next dates in paper diaries or paid apps that upload client data to someone else's server. Vakeel Diary is a simple, private alternative that works in Hindi, works offline in court complexes with poor network, and costs nothing.

## Features (v0.1.0)

- 📅 Add cases with court, court number, case number, CNR, next date and stage
- ⏳ "Aaj / Kal / Is hafte" hearing views with day countdowns, plus an overdue list so no date is silently missed
- 📩 Paste an eCourts SMS/email and auto-fill CNR, case number and next date (parser covered by tests)
- 💬 One-tap Hindi client update message for WhatsApp, or copy to clipboard
- 📆 Export all hearings to your phone calendar (`.ics`, with a day-before reminder)
- ⬇️ Backup / restore your diary as a JSON file
- ✅ Built-in practice checklists: bank account freeze first steps, bail documents, cheque-bounce (NI Act s.138) timeline, cyber-fraud first response
- 📲 Installable PWA — add to home screen, works fully offline

## Privacy

Everything is stored in `localStorage` on your device. Nothing is sent anywhere. The app does not scrape eCourts or bypass CAPTCHAs; you paste messages you already received.

## Run locally

```bash
git clone <this-repo>
cd vakeel-diary
python3 -m http.server 8000   # then open http://localhost:8000
```

No build step, no dependencies: plain HTML, CSS and JavaScript.

## Tests

```bash
node --test "tests/*.test.js"
```

## Roadmap

- v0.2: fee-pending tracker, print-friendly cause-list view
- v0.3: more UI languages, CSV/Excel import
- v0.4: password-encrypted backup

## Maintainer

Built and maintained by **Adv. Akash Kasana** (Delhi / Ghaziabad), from daily district-court practice. Feature requests and bug reports are welcome as GitHub Issues — Hindi mein bhi likh sakte hain.

## Disclaimer

Checklists in this app are general information, not legal advice. Always verify dates against the official court record.

## Licence

MIT — see [LICENSE](LICENSE).
