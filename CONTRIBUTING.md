# Contributing to Vakeel Diary

Dhanyavaad! Contributions from advocates and developers are both welcome.

## For advocates (no coding needed)
- Open an Issue describing a problem from your daily practice (Hindi or English).
- Suggest a checklist for your practice area.
- Report any date-parsing mistake with the exact message text (remove client names first).

## For developers
1. Fork, branch, and keep changes small.
2. No build step and no new dependencies without discussion — this app must stay runnable by opening `index.html`.
3. Run `node --test "tests/*.test.js"` before opening a pull request; add tests for parser changes.
4. Never include real client names, case details or documents in code, tests or screenshots — dummy data only.
5. Do not add eCourts scraping or CAPTCHA bypass. Vakeel Diary only parses text the user pastes.

## Privacy rule
No analytics, no trackers, no network calls with user data. Ever.
