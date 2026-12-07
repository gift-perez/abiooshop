# Deploying abiooshop on Vercel (free)

Vercel runs the app as a PHP function. It scales down after a few minutes without
visitors and wakes in a second or two, instead of the ~1 minute a sleeping Render
free service needs. The database stays on Neon, and product photos go to Cloudinary.

| Part | Service | Notes |
| --- | --- | --- |
| App | Vercel (Hobby, free) | PHP 8.4 via the community [`vercel-php`](https://github.com/vercel-community/php) runtime |
| Database | Neon (free) | The same database the Render deploy uses |
| Product photos | Cloudinary (free) | Vercel can't save uploaded files to disk |

## How it fits together

- [`vercel.json`](vercel.json): runs `api/index.php` with PHP 8.4 in Singapore (`sin1`, next to the
  Neon database). It serves files in `public/` directly and sends every other request to Laravel.
  It also sets the non-secret settings, and points Laravel's caches at `/tmp`, the only writable folder.
- [`api/index.php`](api/index.php): loads Laravel's normal `public/index.php`.
- `composer.json` → `scripts.vercel`: the PHP runtime runs this during the build. It builds the
  front end, so Laravel can read `public/build/manifest.json`. Vercel also builds it for the
  static files. Both builds produce identical files.
- [`.vercelignore`](.vercelignore): keeps local folders like `vendor/` and `node_modules/` out of the upload.
- [`app/Services/ProductImageStore.php`](app/Services/ProductImageStore.php): sends admin photo uploads to
  Cloudinary when `CLOUDINARY_URL` is set.

## 1. Create a Cloudinary account

1. Sign up at [cloudinary.com](https://cloudinary.com). The free plan is enough.
2. On the dashboard, copy the **API environment variable**. It looks like
   `cloudinary://<api key>:<api secret>@<cloud name>`. This is your `CLOUDINARY_URL`. Keep it private.

## 2. Push the code

The Vercel files are on the `vercel-deploy` branch. Push it, then either merge it into `main`
or deploy that branch as a preview first.

## 3. Create the Vercel project

1. Sign in at [vercel.com](https://vercel.com) with GitHub. Click **Add New → Project**,
   then import `abiooshop`.
2. Leave **Framework Preset** as **Other**. `vercel.json` sets the build settings.
3. Before deploying, open **Environment Variables** and add these secrets. Paste them carefully:
   a stray space or newline stops Laravel from starting.

   | Name | Value |
   | --- | --- |
   | `APP_KEY` | The same key Render uses, or a new one from `php artisan key:generate --show` |
   | `APP_URL` | Your Vercel address, e.g. `https://abiooshop.vercel.app` (no trailing slash) |
   | `DB_URL` | Your Neon connection string. Prefer Neon's **pooled** string (the host contains `-pooler`), which suits serverless apps |
   | `CLOUDINARY_URL` | From step 1 |

4. Deploy. When it finishes, open the address and test the store:
   1. Browse the shop and open a product.
   2. Log in.
   3. As admin, upload a product photo. It should come back as a `res.cloudinary.com` image.

If `APP_URL` changes (for example, you add a custom domain), update it and redeploy.

## Database changes

Render ran migrations and seeders every time it started. Vercel doesn't, so run them from
your computer against Neon when you add a migration:

```sh
# PowerShell: point this one session at Neon, run, then close the window.
$env:DB_CONNECTION="pgsql"; $env:DB_URL="<your Neon connection string>"
php artisan migrate --force
php artisan db:seed --force   # only when seed data changed; safe to repeat
```

The Neon database already has the tables and demo data from the Render deploy, so a first
Vercel deploy needs nothing here.

## Limits to know

- **Uploads** go to Cloudinary. Without `CLOUDINARY_URL`, uploading on Vercel shows an error
  instead of losing the file.
- **Wake-up:** the first request after ~5 idle minutes starts PHP again, which takes about a second.
  Neon's free plan also pauses an idle database, and it wakes in about a second.
- **Hobby plan:** free for personal, non-commercial projects, which covers a portfolio demo.
- **`vercel-php` is community-maintained**, not an official Vercel runtime.

## Render

The Render setup ([DEPLOY.md](DEPLOY.md)) still works and can run alongside Vercel on the same
database. Render's free disk is also wiped on every restart, so add `CLOUDINARY_URL` there too
to keep admin-uploaded photos.
