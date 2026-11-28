# MESA E-commerce: Build Plan

This plan implements SPEC.md, the v1 spec written 2026-11-24. Build one milestone at a time. Each milestone must pass its quality gates and its ship test before the next one starts.

**Decision (2026-11-24):** pricing, discount and quote logic runs **only on the API**. The client renders the prices and quotes the API returns. This replaces SPEC §6.2's "shared by client display and server".

## 1. Architecture

**Repo shape** (two independent packages, as in the template, with no monorepo tooling):
```
client/   Next.js 16 App Router: storefront (app/(shop)), account, admin (app/admin), Route Handlers for the session
  config/       schema.ts · loader.ts · generate-css.ts · seo.ts · config.json (generated)
  sites/<slug>/ config.json + public/ (logo, OG, hero media)
  scripts/      use-site.mjs · new-site.ts · check-config.ts
  components/   ui/ (primitives) · shop/ (storefront) · sections/ · layout/ · admin/
  lib/          api client, money *formatting* only, auth session (iron-session)
server/   NestJS 11 + Mongoose 9
  src/config/   env.ts (zod) · site-config.ts (loads + validates the shop config)
  src/features/<module>/  controller · service · dto · schema
  lib/          money, phone, slug, pagination, security/*, discounts, quote, stock
  guards/ decorators/ scripts/
```

**Boundaries and rules**
- The **API owns all money and state logic**: catalog pricing, sales, BXGY, codes, quote, stock, order lifecycle. The client never computes a price that gets charged. It only formats integer minor units for display.
- **One config, two readers.** `sites/<slug>/config.json` is validated by the client zod schema at build time. The API loads the same file through `SITE_CONFIG_PATH` and validates the server-relevant subset (currency, pricing, inventory, checkout, shipping, invoices, features) with its own zod schema. CI runs `check-config` against every `sites/*`, so a config that one side rejects can't ship.
- **Per-shop isolation**: one Vercel project, one Render service and one `mesa_<slug>` DB per shop, selected by `MESA_SITE`. Mongo must be a replica set (Atlas), because placement uses transactions.
- **Data flow**: Server Components fetch the public catalog through the API with ISR tags. Client Components use TanStack Query for the cart, account and admin. Mutations go to the API with cookie JWTs, the same way as the template's `lib/auth/*` and `proxy.ts`.
- **Background work**: in-process `setInterval` jobs with DB-level claiming (`findOneAndUpdate` on status + `lockedUntil`), each switchable by env, plus a transactional **outbox** for every side effect.
- **Reuse**: copy and adapt from ../mesa-template following SPEC §2. Never import across repos.

**Quality gates (every milestone)**
- `client`: `npx tsc --noEmit` · `npm run lint` · `npm test` (Vitest, pure libs + config schema) · `npm run build` with `MESA_SITE=demo`
- `server`: `npx tsc --noEmit` · `npm run lint` · `npm test` (Jest unit) · `npm run test:e2e` (Jest + supertest against `mongodb-memory-server` **replica set**, so transactions are real)
- Storefront UI follows the `storefront-design` skill: screenshots at 390 px and 1440 px in light and dark, and Lighthouse mobile ≥ 90 on the pages the milestone touches.
- "Shippable" means the demo shop deploys (Vercel + Render + Atlas) and the milestone's **ship test** passes by hand on the deployed demo.

## 2. Milestones

Each milestone lists its **scope**, **automated tests** and **ship test**, the manual check that proves it works end to end.

### M1: Foundation (repo setup, site config, design system)
*Scope*
- **Repo setup.** Bring both packages to the template's dependency set: zod, TanStack Query, react-hook-form, shadcn base-ui, `motion`, iron-session, and the React Compiler on the client; mongoose, config, throttler, helmet, cookie-parser and compression on the server. Add `.gitignore` (`.env*`, `.private/`, `config/config.json`, `public/site`), `.env.example` in both apps (names only), Prettier and ESLint as in the template, Vitest on the client, Jest e2e plus `mongodb-memory-server` on the server, and a root `README` with the commands.
- **Server skeleton.** Copy `main.ts` (helmet, CORS allowlist, origin guard, ValidationPipe, `/api/v1`), `config/env.ts` (trimmed to what M1 uses, extended per milestone), the throttler guard, `lib/security/client-ip.ts` and `origin-guard.ts`, a Mongo connection that **asserts the replica set at boot**, `GET /api/v1/health` (DB ping + config loaded), and `site-config.ts` loading `SITE_CONFIG_PATH`.
- **Site config.** Write the new `config/schema.ts` per SPEC §15: keep brand/theme/layout/seo/locale/integrations/legal/business; add currency, pricing, inventory, catalog, checkout, shipping, invoices, features, productPage, productCard; use the new `SECTION_VARIANTS`. Major-unit amounts are converted with `toMinor` at load. Cross-field checks (payment methods ↔ settings, at least one shipping method, unique zone ids, contrast) with readable errors. Also `loader.ts`, `use-site.mjs` and `new-site.ts` (adapted; generates `.private/<slug>/{web.env, api.env, CHECKLIST.md}`), plus `scripts/check-config.ts` for all sites. `sites/demo/config.json` is a full demo shop.
- **Design system.**
  - Tokens: `generate-css.ts` extended with colors, radius, shadow, density and **font pairs**. A curated set of about 8 `next/font` pairings is chosen by key in config, because next/font needs static imports.
  - shadcn primitives copied from the template (button, input, field, select, dialog, sheet, popover, dropdown, toast, separator) and restyled to the tokens. New primitives: badge, skeleton, tabs, accordion, price (formats minor units, strikethrough, optional LBP line), quantity stepper, swatch, rating stars.
  - Motion setup: `LazyMotion` + `m`, reduced-motion fallbacks.
  - RTL-ready: logical CSS properties only, `dir` from config.
- **Layout shell.** Navbar (variants from config, cart and account slots stubbed), footer, announcement bar, consent/cookie banner, legal pages, 404, `robots.ts`, and a base `seo.ts` (metadata, noindex outside production).
- **Section renderer.** Home is built from `pages.home.sections`. In M1 the static sections are real: hero, uspStrip, about, faq, marquee, stats, pageHeader, contact, newsletter (UI only). Data-backed sections (productRail, collectionTiles, brandStrip, promoBanner, reviews, gallery, photoReel) render a typed **placeholder skeleton** until their milestone.
- **`/design` page.** A styleguide route showing every token, primitive and section variant. It's `noindex` and available only outside production or to admins later. It's used for screenshot review.

*Tests*
- Config schema: the demo config is valid; a broken fixture for each cross-field rule fails with the expected path.
- `generate-css`: snapshot of the variables for a known theme.
- `toMinor`/`fromMinor` and the price formatter, including the rounding cases.
- Server e2e: `/health` returns 200 with the replica set up; the app refuses to boot on an invalid env or invalid site config.

*Ship test*
- Deploy the demo shop (Vercel + Render + Atlas). The home page renders from config in light and dark.
- Changing `MESA_SITE` to a second fixture site (`sites/demo-2`, different theme, fonts and sections) changes the look with no code changes.
- `/design` shows every primitive.
- Lighthouse mobile ≥ 90 on home.

### M2: Accounts, team and admin shell
*Scope*
- Copy auth, account, two-factor, sessions, login attempts, password reset, email verification, Google sign-in, and mail (layout + account templates).
- Copy team with the **remapped roles and permissions** (SPEC §12.1), the permission/JWT/team-MFA guards, decorators and `create-admin`.
- Copy the client `lib/auth/*`, `proxy.ts`, the session route and the account pages (profile, security, addresses ≤10).
- Admin layout and navigation (SPEC §12.2) with empty sections.
- **Settings** module (DB): exchange rate with history, working days and holidays, pickup hours (template opening-hours editor), order-email recipients, plus the `audit_log` collection and helper.
- Media module (S3 prefix, sharp, blur) with public uploads only.

*Tests*
- e2e: register → verify → login → refresh → logout.
- 2FA enrol and challenge.
- Permission guard matrix (staff/manager/admin × a sample route per permission).
- Exchange-rate update writes the audit log.

*Ship test*
- A customer signs up and verifies by email.
- The admin (`create-admin`) enables 2FA, invites a staff member, and sees only the navigation that role allows.
- Changing the exchange rate updates the LBP display on `/design`.

### M3: Catalog
*Scope*
- Product/variant/options/images/add-ons/made-to-order model with `pre('validate')` rules, variant generation that keeps ids, SKU and stock, and the denormalized fields (`priceMin/Max`, `inStock`, `facetValues`, `brandName`).
- Categories, collections (manual + rule), brands, and `redirects` on slug change.
- Listing endpoint with the `$facet` aggregation, sorts, page-number pagination, and text search with the prefix fallback.
- Admin editors: product edit page with the variant grid and bulk price by option value, media tagged by option value, category/collection/brand CRUD, draft preview link.
- Storefront: `/shop`, category/collection/brand pages with a filter drawer, `/search`, product page (gallery variant, option picker, image switching, `?variant=` URL, sold-out state), and product card variants. Real `productRail`, `collectionTiles` and `brandStrip` sections. ISR tags `product:<id>`, `catalog`.
- `seed-demo` loads about 40 products.
- Prices shown are the **base prices** until M6.

*Tests*
- Unit: variant regeneration (combinations kept, removed and >100 rejected), validation rules, rule-collection → Mongo filter, facet counts.
- e2e: CRUD + listing filters + search; an archived product returns 410; a draft product is hidden from the public.

*Ship test*
- An admin creates a product with 2 options and images by color.
- The shopper filters by color and size, opens the product, switching color swaps the images and URL, and a sold-out variant shows Sold out.
- Lighthouse ≥ 90 on listing and product pages.

### M4: Cart, checkout (COD) and orders
*Scope*
- Guest and user carts (`mesa_cart` cookie, merge on sign-in, TTL), repricing view with line flags, navbar cart and drawer.
- `lib/quote.ts` (server): subtotal, zones/fees/free-over/minimum order, pickup, VAT, ready date from lead time and working days.
- `/checkout/quote` with `quoteHash`. `POST /orders` with an idempotency key, a **transactional placement** (conditional stock decrement in sorted variant order, movements, counter, order), and 409 `quote_changed` / `out_of_stock`.
- COD rules: max total, open orders per phone, blocklist.
- Order statuses and guarded transitions with history; the HMAC checksum.
- **Outbox** + poller. Customer emails: received, confirmed, shipped, delivered, ready for pickup, cancelled.
- Guest order link (hashed token) and `/track`; claiming orders on email verification.
- Account → Orders.
- Admin orders board: tabs, the **Needs confirmation** flow (call/WhatsApp buttons), ship with courier/tracking, deliver with the received currency and amount, refused → offer block, live alerts polling, "New order" (`source: 'admin'`).
- Customer cancel.
- Customers list + blocklist.

*Tests*
- **Two parallel orders for the last unit → exactly one succeeds.**
- Idempotent retry → the same order.
- Cancel twice → one restock.
- Changed quote → 409.
- COD limits and blocklist enforced at both quote and placement.
- Guest-cart merge.
- The outbox sends once despite a retry.
- Status-transition table.

*Ship test*
- A guest places a COD delivery order on the demo shop and gets the email.
- Staff confirm, ship and deliver it, and the order becomes paid in LBP.
- A pickup order follows the same path.
- A second browser can't buy the last unit.
- `/track` works.

### M5: Stock tooling
*Scope*
- Manual adjust/set with a reason, the movement log (per product and global, with filters), low-stock badge and list, the daily `LowStockDigest` job, back-in-stock subscribe + notifier (event + sweep), and the `continue`/`untracked` policies shown on the storefront ("backorder", made-to-order lead time).

*Tests*
- An adjustment writes the right movement and `onHandAfter`.
- The digest is sent only when its list changed.
- A back-in-stock email is sent exactly once per subscription.
- A backorder order sets `hasBackorder`.

*Ship test*
- Sell a variant down to 0 → Sold out. Subscribe → restock in admin → the email arrives → buy.
- The low-stock digest lists the variant.

### M6: Discounts
*Scope*
- Port `promotions` (window/timezone state machine) into `discounts`: sales (`%`/fixed, roundTo), BXGY (at most 3 running), codes (scope, minimum subtotal, limits, first order only, free shipping).
- **Server engine `lib/discounts.ts`** (best sale per line, BXGY cheapest units with sale-vs-BXGY comparison, one code with largest-remainder allocation) plugged into `quote()`.
- Active-sales snapshot cache with schedule-boundary rebuilds and `discounts` ISR revalidation. The API returns **effective prices** for listings and product pages.
- Redemptions inside the placement transaction (`usedCount` conditional increment, held → final/released).
- Cart code entry with the code rate limit. Admin list with live state, forms, and usage stats. Strikethrough prices and BXGY badges on the storefront.

*Tests*
- Engine table tests: stacking, ties, BXGY repeats and cheapest-unit selection, code caps, allocation rounding that sums exactly.
- `usageLimit` race (N parallel → exactly the limit).
- Release on cancel and expiry.
- Schedule state at window edges across time zones.

*Ship test*
- A weekend 20 % sale shows strikethrough prices from its start time and disappears at its end.
- Buy 2 get 1 free gives away the cheapest unit.
- A limit-1 code can be used only once across two browsers.

### M7: Transfer payments, expiry, edits, returns, invoices
*Scope*
- Transfer method: instructions, proof upload (private S3, sniffing, signed URLs, `UploadJanitor`), mark paid.
- `ReservationExpirer` + `TransferReminder` jobs.
- Staff **order edits** (transactional stock deltas, re-quote, paid-order rules, diff email).
- **Returns** (refundable maths, restock, credit notes).
- Invoice + credit-note gapless counters.
- Print pages: invoice (customer + admin), packing slip with bulk print.
- `audit_log` on money actions.
- Product upload fields and lead time in the cart, checkout and packing slip (made-to-order end to end).

*Tests*
- Expiry releases stock and the redemption exactly once, and doesn't race a staff "mark paid".
- Edit stock deltas, including the failure when stock is short.
- Return refund maths with code allocation and VAT.
- Invoice numbers stay gapless under concurrency.
- Upload MIME sniffing rejects a disguised file.

*Ship test*
- A transfer order expires at 48 h (with a shortened hold in staging).
- An edit removes a line and stock comes back.
- A return with restock issues a credit note.
- The invoice prints correctly with the LBP equivalent.

### M8: Customer engagement and content
*Scope*
- Wishlist (DB + localStorage merge) and reviews (moderation, verified buyer, reply, denormalized rating, review link in the delivered email). The `reviews` section.
- Content: banners (hero slides, promoBanner with schedule), plus the gallery, messages, newsletter + campaigns and QR (product/collection targets) copied from the template.
- Real `gallery`, `photoReel` and `promoBanner` sections.
- Order-via-WhatsApp buttons. CallMeBot owner alerts through the outbox.

*Tests*
- One review per user per product; an edit resets it to pending.
- The rating recompute.
- Wishlist merge.
- A CallMeBot failure never blocks placement.

*Ship test*
- A verified buyer's review is approved and shows with its badge, and the rating summary updates.
- A banner scheduled for tomorrow is not visible today.
- The owner gets a WhatsApp alert for a new order.

### M9: SEO and analytics
*Scope*
- JSON-LD (OnlineStore, WebSite SearchAction, ProductGroup/Product/Offer with availability, AggregateRating, shippingDetails, return policy, BreadcrumbList, ItemList).
- Canonical rules (`?variant`, filters, `?page`), sitemaps split by type with images, and 308 redirects.
- Overview analytics (SPEC §12.3) with the nightly best-seller denormalization.

*Tests*
- JSON-LD snapshot for a product with variants.
- The canonical-URL table.
- Sitemap contents (active only).
- Overview aggregations against seeded orders.

*Ship test*
- The Google Rich Results Test passes for a product page.
- The sitemap validates.
- Overview numbers match a hand count over seeded orders.

### M10: Whish, onboarding, launch
*Scope*
- Whish `PaymentGateway` adapter, webhook → `check()`, `PaymentReconciler`, `paid_after_cancel` handling. This step is blocked until the docs arrive (SPEC §22); config rejects `whish` without `WHISH_*`.
- E-commerce onboarding form → `<id>-config.json` → `new-site`, and the updated CHECKLIST.
- Full security audit with the security-audit skill.
- The first client launch rehearsal using the full CHECKLIST test-order script.

*Tests*
- Gateway contract tests with a fake: amount mismatch → flagged, not confirmed; webhook body ignored; late payment → `paid_after_cancel`.
- The onboarding output passes `check-config`.

*Ship test*
- A real shop's config is produced from the form, deployed, and walked through the CHECKLIST.

## 3. Risks to watch
- **Transactions need a replica set.** This is enforced at boot (M1) and in e2e tests, using an in-memory replica set.
- **Whish docs.** M10 isn't on the critical path. Shops can launch with COD + transfer after M7.
- **Config drift between the client and server schemas.** `check-config` validates every site against both.
- **Font flexibility vs next/font static imports.** Handled with a curated pair list (M1).
- **The Lebanese invoice format** is unverified (SPEC §22.4). Confirm with an accountant before M7 ships to a client.
