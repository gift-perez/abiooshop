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
| Pass (automated) | 29 |
| Pass (manual) | 0 |
| Not Run | 29 |
| Fail | 0 |
| Blocked | 0 |
| **Total written** | **58** |

> "Not Run" cases are manual UI / browser tests not yet executed (E2E with Playwright is planned). All automated feature tests pass.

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
- Full E2E browser flows (Playwright planned)
- Responsive layout (manual)
- Accessibility / Lighthouse
- Performance

---

## End-to-End Tests (Playwright)

18 tests in 5 spec files covering the critical user journeys. Run with `npm run e2e` after starting the dev server (`composer run dev`). The global setup resets the local SQLite database before each run.

| File | Tests | Covers |
|---|---|---|
| `e2e/shop-browse.spec.ts` | 4 | Home, listing, product detail, 404 |
| `e2e/cart-guest.spec.ts` | 3 | Guest add to cart, login replaces cart, merge on register |
| `e2e/checkout.spec.ts` | 4 | Guest redirect, full checkout + demo payment, phone validation, empty cart |
| `e2e/order-cancel.spec.ts` | 3 | View orders, cancel restores stock, IDOR check (404) |
| `e2e/admin-access.spec.ts` | 4 | Admin panel, 403 for customers, login redirect |
| **Total** | **18** | |

> Status: Written and committed. Run against live server to record pass/fail results.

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
- E2E tests not yet written. The `/e2e` folder and Playwright setup are the next phase.
- SQLite (test database) differs from PostgreSQL (production). Postgres-specific behavior is not exercised by the test suite.

---

## Recommendations

1. Add Playwright E2E tests for the 5 critical user journeys: browse → add to cart → checkout → pay (demo) → cancel.
2. Add a GitHub Actions workflow running `php artisan test` on every pull request.
3. Document the PH-only phone format requirement in the checkout form UI.
4. Consider adding an E2E smoke test that runs against the live Vercel URL in CI (using a separate test user account).
