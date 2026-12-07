# Test Summary Report — ABIIO SHOP

**Branch:** `vercel-deploy`
**Commit:** `7de8d23` (pre-QA baseline); QA changes on top of this
**Date:** December 2026
**Tester:** gift-perez

---

## Scope and Environment

Tested the full application: shop browsing, cart (guest and authenticated), checkout, order lifecycle, admin panel (product CRUD, order management), Cloudinary image upload, and all authentication flows.

| Item | Value |
|---|---|
| OS | Windows 11 |
| PHP | 8.4 (dev), 8.4 (Vercel production) |
| Browsers | Chrome 131, Firefox 133 (manual); SQLite in-memory (automated) |
| App URL | https://abiior.vercel.app |

---

## Test Case Summary

| Status | Count |
|---|---|
| Pass (Pest PHP) | 25 |
| Pass (Playwright E2E) | 7 |
| Pass (Pest PHP + Playwright) | 11 |
| Not Run | 19 |
| Fail | 0 |
| Blocked | 0 |
| **Total written** | **62** |

> "Not Run" cases cover scenarios not yet automated: AUTH edge cases (duplicate email, password mismatch), cart UI operations (remove, clear, update), CHK-02 (summary display), ORD-05 (failed payment), ORD-07/09 (cancel/complete guards), and security probes (XSS, SQL injection, CSRF, debug mode).

---

## CI

GitHub Actions workflow at [`.github/workflows/tests.yml`](../.github/workflows/tests.yml) runs the full Pest suite on every push to `main`/`vercel-deploy` and on pull requests to `main`.

---

## Automated Test Results

**Framework:** Pest PHP 3
**Run:** `php artisan test --no-coverage`

```
Tests:    50 passed (158 assertions)
Duration: 5.59s
```

| Test file | Tests | Result |
|---|---|---|
| Auth tests (5 files) | 14 | All pass |
| Settings tests (2 files) | 7 | All pass |
| DashboardTest | 1 | Pass |
| ProductImagesTest | 6 | All pass |
| ShopFlowTest | 14 | All pass |
| ExampleTest / Unit | 2 | Pass |
| **Total** | **50** | ✅ |

---

## Bugs Found

| ID | Severity | Title | Status |
|---|---|---|---|
| BUG-001 | Medium | `updateCart` bypasses out-of-stock guard | Fixed |

### BUG-001 Details
`PUT /cart/update/{productId}` had no stock check before calling `CartService::setQuantity()`. Because `setQuantity` applies `max(1, min($qty, $product->stock))`, requesting any quantity for a stock=0 product wrote `quantity=1` to the cart. This is confusing to users (item in cart, but checkout would immediately fail). The fix added the same `$product->stock < 1` guard used by `addToCart`. A regression test was added.

No other bugs were found.

---

## Automated Test Coverage

The following areas are covered by the Pest suite with real assertions:

- Shop rendering (listing, detail)
- Cart: add, stock cap, out-of-stock, login replaces guest cart, merge on registration, buy-now removes from cart, **update with 0-stock (new)**
- Checkout: stock reservation in DB transaction, database prices (not client-supplied), stock failure at checkout time
- Orders: demo payment (paid/failed), customer cancel restores stock, ownership check (IDOR), admin deliver, admin cancel with reason validation
- Admin: product CRUD, order management, role-based access control
- Auth: register, login, role self-assignment blocked
- Images: Cloudinary upload signature, local fallback, image deletion, shared-image protection
- Seeders: idempotent product and order seeders

**Not covered by automated tests:**
- Responsive layout (manual)
- Accessibility / Lighthouse
- Performance / load testing

---

## End-to-End Tests (Playwright)

18 tests in 5 spec files covering the critical user journeys. Run with `npm run e2e` after starting the dev server (`composer run dev`). The global setup resets the local SQLite database before each run.

| File | Tests | Result |
|---|---|---|
| `e2e/shop-browse.spec.ts` | 4 | ✅ All pass |
| `e2e/cart-guest.spec.ts` | 3 | ✅ All pass |
| `e2e/checkout.spec.ts` | 4 | ✅ All pass |
| `e2e/order-cancel.spec.ts` | 3 | ✅ All pass |
| `e2e/admin-access.spec.ts` | 4 | ✅ All pass |
| **Total** | **18** | ✅ |

```
Tests:    18 passed (0 failed)
Duration: 4.6m
Browser:  Chrome (system install, channel: 'chrome')
Base URL: http://abiooshop.test
```

---

## Non-Functional Checks

| Check | Tool | Result |
|---|---|---|
| Responsive (375px) | Manual | Home page usable; cart and checkout readable |
| Responsive (1280px) | Manual | Full layout renders correctly |
| APP_DEBUG | Vercel env + manual | `false` in production — no stack traces exposed |
| Auth protection | Pest | Admin routes 403 for customers; guest routes redirect to login |

---

## Known Limitations

- No staging environment. Production is Vercel Hobby (free) on `vercel-deploy` branch.
- Phone validation accepts PH numbers only. This is intentional (the app is a Philippine-market demo) but is not documented for the customer.
- Payment is demo only. Labelled clearly in the UI.
- No staging environment. Tests run against the local Herd instance (`http://abiooshop.test`).
- SQLite (test database) differs from PostgreSQL (production). Postgres-specific behavior is not exercised by the test suite.

---

## Recommendations

1. Document the PH-only phone format requirement in the checkout form UI (currently only surfaced as a validation error).
2. Add an E2E smoke test that runs against the live Vercel URL in CI using `SKIP_GLOBAL_SETUP=1 E2E_URL=https://abiior.vercel.app npm run e2e`.
3. Consider adding visual regression tests for the storefront's editorial layout.
