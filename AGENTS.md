# ShopLedger — Agent Guide

## Project overview

ShopLedger is a small Node.js and Express point-of-sale app for product checkout, customer khata credit and settlements, inventory, and GST reporting. The browser UI is static content served from `public/`; JSON API routes are mounted under `/api`.

## Architecture

- `server.js` creates and exports the Express app, mounts routers, serves `public/`, and exposes the printable order invoice at `GET /orders/:id/invoice`.
- `routes/` contains the product/coupon, order, customer, and reporting endpoints.
- `lib/` contains pricing, GST, coupons, inventory, orders, khata ledger, invoice rendering, reporting, date, and JSON store logic.
- `config.js` holds shop settings, the default GST rate and HSN slab map, inventory defaults, coupon rules, and the admin export key.
- `data/db.json` is both the checked-in sample data and the live persistence file used by `lib/store.js`.
- `public/index.html`, `public/js/app.js`, and `public/css/style.css` implement the browser interface.
- `docs/architecture.svg` is the architecture diagram.

## Development

- Runtime: CommonJS JavaScript on Node.js; dependencies are declared in `package.json` (`express`, `body-parser`).
- Start command: `npm start` (runs `node server.js`).
- `npm test` is currently a placeholder that exits with an error; do not treat it as a test suite.
- No dependency lockfile is present. Avoid adding dependencies unless the change needs them.

## Data and behavior cautions

- `lib/store.js` reads and rewrites the full `data/db.json` file synchronously. Preserve existing records when changing persistence behavior; do not reset or re-seed data as part of unrelated work.
- Checkout in `routes/orders.js` uses `lib/pricing.js`, `lib/coupons.js`, and `lib/tax.js`; order line items currently store HSN but not `gstRate`.
- `lib/invoice.js` recalculates invoice figures separately from checkout. It currently uses a default GST rate when an item has no `gstRate` and applies coupon discounts differently. Any change to checkout totals, tax slabs, or coupon rules should review invoice rendering and `lib/reports.js` reconciliation together.
- `lib/tax.js` looks up HSN slab rates by exact key in `config.js`, then falls back to the configured default rate.
- Keep admin credentials out of logs and responses. The current admin export key is configured in source and passed as a query parameter; consider this when touching that endpoint.

## Change guidance

- Keep route handlers thin where practical and put reusable business rules in `lib/`.
- Preserve the existing public API paths unless the task explicitly changes them.
- Make narrowly scoped changes and avoid editing `data/db.json` unless the task requires a data migration or fixture update.
- When adding or changing behavior, add meaningful automated coverage; first establish a real test framework because the current `npm test` script is only a placeholder.
- Update `docs/architecture.svg` when a structural change makes the diagram inaccurate.
