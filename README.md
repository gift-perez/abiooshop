# ABIIO SHOP

**An unofficial band-merch store with The 1975 as the headline collection.** Customers browse, filter, add to cart, check out and pay with a simulated GCash flow, then track their orders. Admins manage products and fulfil orders.

**Live demo:** https://abiior.vercel.app
<sub>Payments are simulated; please don't enter real personal details.</sub>

![ABIIO SHOP home page](docs/screenshots/01-home.png)

---

## Highlights

- **Editorial storefront.** A monochrome, record-sleeve-inspired home page with a hero, a "Side A" tracklist for the headline band, "Side B" collection tiles and new arrivals.
- **Full shopping flow.** Shop filters by band and category, product pages with live stock, a cart, **Buy Now**, a validated checkout, a demo GCash payment (success, failure or cancel) and order tracking.
- **Order lifecycle.** Orders move `pending → paid → delivered → completed`. Customers or admins can cancel, and cancelling puts the stock back.
- **Admin dashboard.** Admins create, edit and delete products (with image upload and preview), mark orders delivered and cancel orders.
- **Consistent product photos.** Every photo is cut out and placed on a white square by a small local script ([`tools/product-photos/whiten.py`](tools/product-photos/whiten.py)).

## Screenshots

| Shop & filters | Product | Cart |
| --- | --- | --- |
| ![Shop](docs/screenshots/02-shop.png) | ![Product](docs/screenshots/03-product.png) | ![Cart](docs/screenshots/04-cart.png) |

| Checkout | Demo GCash payment | Order tracking |
| --- | --- | --- |
| ![Checkout](docs/screenshots/05-checkout.png) | ![Payment](docs/screenshots/06-payment.png) | ![Orders](docs/screenshots/07-orders.png) |

| Admin: products | Admin: orders |
| --- | --- |
| ![Admin products](docs/screenshots/08-admin-products.png) | ![Admin orders](docs/screenshots/09-admin-orders.png) |

## Tech stack

| Layer | Tools |
| --- | --- |
| Backend | Laravel 12 (PHP 8.4), Pest tests |
| Frontend | Inertia.js v2, React 19, TypeScript, Tailwind CSS 4, shadcn/ui components |
| Database | PostgreSQL on [Neon](https://neon.com) in production, SQLite locally |
| Hosting | [Vercel](https://vercel.com) (serverless PHP), product uploads on [Cloudinary](https://cloudinary.com) |

## Engineering notes

- **No overselling.** Checkout reserves stock inside a database transaction with row locks (`lockForUpdate`), so two shoppers can't buy the last item at the same time.
- **Prices come from the database.** Order totals are recalculated on the server from database prices, never from values sent by the browser.
- **One cart service.** [`CartService`](app/Services/CartService.php) handles guest carts (stored in the session) and account carts (stored in the database) through the same code. Logging in shows the account's own saved cart; registering keeps the guest's picks. Buy Now takes the purchased item out of the cart.
- **Access control.** Admin is a role that can't be set through any form. Admin routes sit behind middleware, and customers can only see and act on their own orders. Guests and customers don't receive admin route names in the page either.
- **Production hardening.** HTTPS only, with proxy trust, secure cookies and HSTS, plus security headers. Debug mode is off, all secrets come from environment variables, login is rate-limited, and `composer audit` and `npm audit` report no known vulnerabilities as of the last update.
- **Tests.** 50 Pest tests cover the shop, cart, checkout, payment, cancellation, admin actions, authentication and the product seeder. The app was also verified against PostgreSQL in the production Docker image before deploying.

## Run it locally

**Requirements:** PHP 8.2–8.4 and Composer (or [Laravel Herd](https://herd.laravel.com)), plus Node.js 22.

```bash
git clone https://github.com/gift-perez/abiooshop.git
cd abiooshop
composer install
npm ci
cp .env.example .env
php artisan key:generate
touch database/database.sqlite        # Windows: type nul > database\database.sqlite
php artisan migrate --seed            # prints a generated admin password if ADMIN_PASSWORD is empty
composer run dev                      # http://localhost:8000
```

- **Admin login.** Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` before seeding, or rerun `php artisan db:seed --class=UserSeeder` afterwards.
- **Tests.** Run `php artisan test`.

## Deploying

The production setup is free: Vercel (serverless PHP) for the app, Neon for Postgres, and Cloudinary for admin-uploaded product images. See **[DEPLOY-VERCEL.md](DEPLOY-VERCEL.md)** for the step-by-step guide.

A Docker-based alternative (Render + Neon) is also documented in **[DEPLOY.md](DEPLOY.md)** for self-hosting on any container platform.

## Product photos

Photos live in `public/images/products/{band}/{band}_{category}.jpg`. The seeder attaches them automatically, and the white-background script keeps the originals outside the public folder. See [`public/images/products/README.md`](public/images/products/README.md).

## Project structure (main parts)

```
app/Services/CartService.php       cart logic for guests and accounts
app/Http/Controllers/              shop, cart, orders, admin products
database/seeders/                  admin account + demo catalogue
resources/js/pages/                Inertia pages (storefront, account, admin)
resources/js/layouts/              storefront and account layouts
docker/, Dockerfile                production image (Docker/Render alternative)
vercel.json, api/index.php         Vercel serverless entry point
tools/product-photos/whiten.py     background-removal script for product photos
```

## Quality Assurance

The `/qa` folder holds the full QA portfolio produced for this project.

| Artifact | Description |
|---|---|
| [qa/test-plan.md](qa/test-plan.md) | Scope, risk areas, test types, tools and exit criteria |
| [qa/test-cases.csv](qa/test-cases.csv) | 58 test cases (AUTH, CART, CHK, ORD, ADM, SHOP, SEC) with preconditions, steps, expected results and status |
| [qa/bug-reports/](qa/bug-reports/) | Individual bug reports with root cause, impact and fix reference |
| [qa/test-summary-report.md](qa/test-summary-report.md) | Totals, bug counts, coverage summary and recommendations |

### Bugs found and fixed

| ID | Severity | Module | Summary |
|---|---|---|---|
| [BUG-001](qa/bug-reports/BUG-001.md) | Medium | Cart | `updateCart` bypassed the out-of-stock guard — a 0-stock item could be written to the cart via a direct `PUT /cart/update/{id}` request |
| [BUG-002](qa/bug-reports/BUG-002.md) | High | Security | Admin credentials (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) accidentally committed to `.editorconfig` and pushed to the public repository |

### How to run the automated tests

**Backend / feature tests (Pest PHP):**
```bash
php artisan test
```
50 tests, 158 assertions — all pass against SQLite in-memory.

**End-to-end tests (Playwright):**
```bash
# 1. Make sure your local site is running (Laravel Herd or composer run dev)
#    Default base URL is http://abiooshop.test (Herd) — override with E2E_URL if needed.

# 2. Run the E2E suite (resets the local DB automatically)
npm run e2e

# Open the HTML report
npm run e2e:report

# Run with Playwright's interactive UI
npm run e2e:ui
```

The E2E suite covers 5 areas: shop browsing, guest cart, full checkout + demo payment, order cancellation, and admin access control.

> Point at the live Vercel instance instead:
> `SKIP_GLOBAL_SETUP=1 E2E_URL=https://abiior.vercel.app npm run e2e`

### Test accounts (dummy)

| Role | Email | Password |
|---|---|---|
| Admin | Set via `ADMIN_EMAIL` env var (default `admin@example.com`) | Set via `ADMIN_PASSWORD` env var (default `useruser` locally) |
| Customer | Registered on the fly by E2E tests, or via `/register` | `password` |

> Never use real credentials. These accounts hold no real personal data.

## Disclaimer & credits

**ABIIO SHOP** is a portfolio project and an **unofficial fan store**. It isn't affiliated with The 1975, Dirty Hit, or any artist or label shown. Band names are used for identification only, and product images belong to their respective owners. No real payments are processed.

The project builds on the [Laravel React starter kit](https://github.com/laravel/react-starter-kit).
