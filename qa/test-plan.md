# Test Plan — ABIIO SHOP

**Project:** ABIIO SHOP (abiior)
**Repository:** https://github.com/gift-perez/abiooshop
**Live URL:** https://abiior.vercel.app
**Commit tested:** `vercel-deploy` branch (see summary report for exact hash)
**Date:** December 2026

---

## 1. Scope

### In scope
- Shop browsing (home, listing, product detail)
- Cart — guest (session) and authenticated (database), add/update/remove/clear
- Cart ownership rules: account cart wins on login; guest cart merges into new registration
- Checkout and order placement (with stock reservation)
- Order lifecycle: pending → paid → delivered → completed; cancellations by customer and admin
- Demo payment simulation (GCash mock — no real payments processed)
- Admin panel: product CRUD, order management, role-based access
- Product image upload to Cloudinary (and local-disk fallback)
- Authentication flows: register, login, logout, password reset, email verification
- Authorization: role checks, order ownership (IDOR protection)
- Input validation and negative paths
- Basic security: access control, IDOR, injection-style input, XSS strings

### Out of scope
- Real payment processing (the payment gateway is a labeled demo)
- Email delivery (mailer is set to `log` in production — no real emails sent)
- `subscriptions` / `subscription_items` / `personal_access_tokens` tables — present in schema from Laravel starter kit but not used by the app
- Performance load testing (single-user portfolio demo)
- Third-party services beyond Cloudinary (tested with mocked HTTP responses)

---

## 2. Test Types

| Type | Included | Notes |
|---|---|---|
| Functional | Yes | Core user flows and admin flows |
| Regression | Yes | Re-run full Pest suite after every fix |
| Negative / edge | Yes | Out-of-stock, oversell, bad input, empty cart, ID tampering |
| Security (basic) | Yes | IDOR, role bypass, XSS/injection input in forms |
| Responsive | Partial | Manual check at 375px, 768px, 1280px |
| Accessibility | Partial | Lighthouse audit on key pages |
| Performance | Partial | Lighthouse on home and shop listing |
| E2E (automated) | Planned | Critical paths via Playwright |

---

## 3. Environments

| Item | Value |
|---|---|
| OS | Windows 11 (dev), Vercel serverless (prod) |
| PHP | 8.4 (Vercel), 8.2+ (local dev) |
| Browsers | Chrome 131, Firefox 133 |
| Viewports | 375×812, 768×1024, 1280×800 |
| Test database | SQLite in-memory (`RefreshDatabase`) for unit/feature tests |
| Production database | Neon PostgreSQL |
| App version | `vercel-deploy` branch |

---

## 4. Tools

| Tool | Purpose |
|---|---|
| **Pest PHP 3** | Backend unit/feature tests (native framework) |
| **Playwright** | End-to-end browser tests (planned) |
| **Lighthouse** | Accessibility, performance, basic security headers |
| Manual browser | Exploratory testing and verification |

---

## 5. Entry and Exit Criteria

### Entry criteria
- Migrations run against test database (`php artisan test` uses SQLite `RefreshDatabase`)
- Seeders produce a known state: 16 products, 1 admin, demo orders
- App starts locally (`composer run dev`)
- All existing tests were green before this QA cycle began

### Exit criteria
- No open Critical or High severity bugs
- ≥ 90% of test cases show Pass or N/A status
- All automated Pest tests pass
- Summary report written with real numbers

---

## 6. Risk Areas (ranked)

| Rank | Area | Reasoning |
|---|---|---|
| 1 | **Checkout / stock reservation** | A race condition or oversell bug here means orders can be placed for items with no stock — a real revenue bug. Code uses `lockForUpdate()` in a DB transaction, which should prevent it, but this is the highest-consequence area. |
| 2 | **Order ownership (IDOR)** | A customer accessing or paying another customer's order is a security issue. Routes use `abort_unless($order->belongsToUser($user), 404)`. |
| 3 | **Admin access control** | Admin panel routes behind `AdminMiddleware`. Self-registration as admin and horizontal privilege escalation must be blocked. |
| 4 | **Cart merge on registration** | Guest items must move to the new account correctly, capped by stock. |
| 5 | **Order cancellation + stock restore** | Cancel must restore stock exactly once. Admin cancel requires a valid reason from an allow-list. |
| 6 | **Buy Now** | Shortcut bypasses normal cart; must also deduct the item from the regular cart if it was there. |
| 7 | **Cloudinary upload** | On Vercel, local-disk uploads silently fail. Without `CLOUDINARY_URL`, the error should be clear. |

---

## 7. Assumptions and Limitations

- Phone number validation is PH-specific (`/^(\+63|0)9\d{9}$/`). International numbers are out of scope.
- Payment is demo only. The "pay" button is clearly labelled as a simulation.
- Automated tests run against SQLite; production uses PostgreSQL. Schema is managed by migrations so the difference is controlled, but any Postgres-specific behavior (e.g., case-sensitive `LIKE`) is not exercised by the test suite.
- No staging environment exists. Production is Vercel Hobby (free), so only the `vercel-deploy` branch is live.
- E2E tests against the live Vercel URL depend on network connectivity and cold-start latency.
