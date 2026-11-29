# ShopLedger

## Stack
- Node.js and Express, with body-parser for JSON requests.
- Browser UI in `public/`; application data is stored in `data/db.json`.

## Module map
- `routes/customers.js` — customer listing and Khata settlements.
- `routes/orders.js` — order listing, creation, and cancellation.
- `routes/products.js` — product and active coupon listings.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and export.
- `lib/coupons.js` — coupon lookup, validation, and discounts.
- `lib/dates.js` — date formatting, normalization, and fiscal years.
- `lib/inventory.js` — stock lookup, checking, deduction, release, and summary.
- `lib/invoice.js` — invoice figures and printable HTML rendering.
- `lib/ledger.js` — customer balances, Khata charges, reversals, and settlements.
- `lib/orders.js` — order creation, retrieval, cancellation, and filtering.
- `lib/pricing.js` — subtotals, discounts, and order totals.
- `lib/reports.js` — dashboard and GST reconciliation calculations.
- `lib/store.js` — JSON database reads, writes, and audit entries.
- `lib/tax.js` — GST rate lookup and CGST/SGST split.

## Commands
- Start the app: `node server.js` (or `npm start`).
- Run Node tests: `node --test`. The package's `npm test` script currently exits with an error; no test suite is specified there.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module or modules the ticket is about.
3. Tests must never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Invoice total and GST breakdown do not match what the customer was billed.
Allowed implementation files: `lib/invoice.js`; `lib/tax.js` only if truly needed.
