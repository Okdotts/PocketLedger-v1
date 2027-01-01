# PocketLedger

A private, mobile-first, offline-capable personal expense tracker.

## Run locally
1. Extract the ZIP.
2. Open a terminal in the extracted `PocketLedger` folder.
3. Start a local static server, for example:
   - Python: `python -m http.server 8000`
   - Node (if installed): `npx serve .`
4. Open `http://localhost:8000`.

For installability and offline service-worker support, use localhost during testing or deploy the folder to a static HTTPS host. Opening `index.html` directly still allows basic local use, but PWA installation and offline caching require localhost/HTTPS.

## Included
- Manual plain-text expense entry and categories
- Optional income sources and estimated savings
- Monthly budget, progress thresholds and daily/weekly guidance
- Budget warning without blocking actual expense records
- Category breakdown and six-month comparison
- Evening spending review prompts based on previous recorded categories
- JSON export and restore
- November/December 2026 sample records
- Local browser storage and basic offline app shell

## Privacy and data
Records are stored in this browser using localStorage. There is no account, server sync, analytics, or bank connection. Anyone with access to this browser profile may be able to see the records. Browser data clearing can erase them; export backups regularly.

## Current limitations
- This first build provides an evening review on demand and a limited browser notification check when the app is opened after 7pm. It does not yet provide reliable scheduled reminders while fully closed; that requires additional platform-specific notification support and, for dependable background delivery, a push service.
- Budget allocation is guidance. Unused budget is not transferred to a bank account. The current build estimates savings as income minus recorded expenses; it does not yet close and roll a month-end savings ledger automatically.
- The trade-off prompt is a planning acknowledgement, not a fully itemized future category reallocation engine.
- Data is local to this browser/device. Export and restore are the backup path; there is no cross-device sync.
