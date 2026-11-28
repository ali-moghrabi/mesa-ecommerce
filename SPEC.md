# MESA E-commerce: Specification

A customizable online-store template sold to many shops, built the way **mesa-template** is built for restaurants. One repo serves every shop. Each shop gets its own deployment, database and `config.json`, and its own staff run it from an admin panel.

Status: v1 spec, written 2026-11-24 from an interview with the product owner. Decisions marked **(D)** were explicitly chosen; everything else is a default that follows from them and can be challenged.

---

## 0. Decisions at a glance

| Area | Decision |
|---|---|
| Market | **Lebanon-first (D)**: USD charge, optional LBP display, delivery zones (no postal codes), COD culture |
| Deployment | **Same as mesa-template (D)**: per shop one Vercel project + one Render service + one `mesa_<slug>` DB, `MESA_SITE` selects the shop |
| Code reuse | **Copy and adapt (D)** modules from mesa-template into this repo; the two repos diverge freely |
| Product kinds | **Physical + made-to-order (D)**. No digital goods, no services/bookings |
| Variants | **Up to 3 options → up to 100 variants per product (D)**, each variant with its own SKU, price, stock, weight |
| Custom input | **Paid add-ons, file upload, lead time (D)**. No free text fields in v1 |
| Catalog | **Flat categories + collections + brands + faceted filters (D)** |
| Catalog size | **≤ ~5,000 products (D)**: MongoDB indexes + aggregation, no search engine |
| Guest checkout | **Allowed (D)**: cookie cart, merged on sign-in |
| COD fraud | **Staff confirmation call + limits & blocklist (D)**. Defaults: $500 max, 2 open COD orders per phone **(D)** |
| Stock reservation | **At order placement (D)**, atomic per variant. Online-unpaid / transfer orders hold stock until they expire |
| Out of stock | **Per-variant policy (D)**: `deny`, `continue` (backorder) or `untracked` |
| Stock locations | **Single count (D)** |
| Stock tooling | **Movement log, low-stock alerts, back-in-stock notify (D)**. No CSV import in v1 |
| Payments | **COD, Whish, manual transfer (D)**. No card gateway in v1 |
| Currency | **USD charge, LBP display (D)** |
| Returns | **Admin-handled (D)** |
| Invoices | **Sequential printable invoice + VAT, packing slip (D)** |
| Shipping fees | **Zones + flat fee + per-zone free-over (D)** |
| Delivery methods | **Home delivery + store pickup (D)** |
| Fulfillment | **Statuses + optional courier/tracking (D)**, single shipment per order |
| COD cash | **Marked paid when delivered (D)**; refusals feed the blocklist |
| Discounts | **Automatic sales, coupon codes, Buy X Get Y (D)** |
| Stacking | **Best automatic sale per line + at most one code (D)**. BXGY is an automatic sale **(D)** |
| Price drift | **Always reprice, re-confirm if the total changed (D)** |
| Order edits | **Before shipping, with stock sync (D)** |
| Extras | **Wishlist, product reviews (D)**. Reviews from **any signed-in user**, moderated, "verified buyer" badge **(D)** |
| WhatsApp | **Order-via-WhatsApp as an alternative (D)**; owner alerts via **CallMeBot (D)** |
| Roles | **Reuse customer/staff/manager/admin, remapped (D)** |
| Admin reuse | **Overview, newsletter + campaigns, messages, gallery + QR (D)** |
| Language | **English only, RTL-ready (D)** |
| SEO | **Product rich results + product sitemap (D)**. No Merchant/Meta feeds, no GA4 e-commerce events in v1 |
| Content split | **Same as template (D)**: layout and rules in `config.json`, catalog and marketing data in the DB |
| Sections | **Product rails, collection/brand tiles, hero + promo banners, trust & content (D)** |
| Order alerts | **Live admin alerts + email + WhatsApp (D)** |
| Onboarding | **E-commerce onboarding form (D)** |
| Guest tracking | **Secret link + lookup by number & email/phone (D)** |
| Transfer orders | **Hold stock 48h, reminder at 24h, then auto-cancel (D)** |
| Mixed lead times | **Ship together when everything is ready (D)** |
| Uploads | **JPG/PNG/WebP/PDF, 10 MB, private S3, signed URLs, orphans deleted after 7 days (D)** |
| Images | **Up to 20 per product, tagged by option value (D)** |
| Variant URL | **`/products/<slug>?variant=<id>`, canonical without the param (D)** |

### Non-goals for v1
Digital goods, bookings, card gateway, multi-location stock, partial shipments, courier APIs, international shipping, express rates, tiered-spend discounts, gift cards / store credit, abandoned-cart emails, customer-initiated returns, CSV import/export, Arabic / bilingual content, Google Merchant / Meta feeds, GA4 e-commerce events, custom roles, admin page builder, nested categories, Atlas Search.

---

## 1. Architecture & deployment

Same shape as mesa-template.

- **Web**: `client/`, Next.js 16 (App Router, React 19, React Compiler), Tailwind 4, shadcn/base-ui, TanStack Query, react-hook-form + zod, iron-session. Deployed on **Vercel**, one project per shop.
- **API**: `server/`, NestJS 11 + Mongoose 9 on **Render**, one service per shop.
- **DB**: one shared Atlas cluster with a separate database `mesa_<slug>` per shop, ideally with its own DB user.
- **Media**: one shared S3 bucket, `S3_KEY_PREFIX=<slug>/`. Public catalog images go under `<slug>/media/…`; private customer uploads go under `<slug>/private/…`, which is never public and is served only through signed URLs.
- **Mail**: the shared SMTP provider, with `"<Shop name> <MAIL_FROM_EMAIL>"`.
- **Site selection**: `MESA_SITE=<slug>`. `scripts/use-site.mjs` copies `sites/<slug>/config.json` → `config/config.json` and `sites/<slug>/public` → `public/site` before dev and build. The API reads the same config through `SITES_PATH`.
- **Scaffold present**: `client/` (Next 16.4.6, empty app) and `server/` (Nest 11, default app). Everything below gets built into them.

### Background work
There's no separate worker. Like the template's `PaymentReconciler`, jobs run as in-process `setInterval` services with a `busy` guard, each switchable off by env var. Every job must be **idempotent** and **safe if two instances run**: they claim work with conditional updates (`findOneAndUpdate` on a status plus a `lockedUntil` field), not in-memory locks.

| Job | Every | Does |
|---|---|---|
| `PaymentReconciler` | 5 min | Checks Whish payments still `pending`, marks them paid or failed |
| `ReservationExpirer` | 1 min | Cancels expired `awaiting_payment` orders (online: 30 min; transfer: 48 h) and releases their stock |
| `TransferReminder` | 15 min | Sends the 24 h reminder for unpaid transfer orders (once, flag `reminderSentAt`) |
| `LowStockDigest` | daily, shop time 08:00 | Emails variants at or below threshold (only if the list changed since the last digest) |
| `BackInStockNotifier` | event + 5 min sweep | Emails subscribers when a variant goes from unavailable to available |
| `UploadJanitor` | hourly | Deletes private uploads not attached to an order after 7 days |

---

## 2. What to reuse from mesa-template

Copy, then adapt. Keep the template's conventions: integer minor units, a strict zod config, the `lib/` shared helpers, feature modules, permission guards, mail templates and layout.

| Template module | Action |
|---|---|
| `auth`, `account`, `two-factor`, guards, strategies, `lib/security/*`, sessions, login attempts, password reset, email verification, Google sign-in | **Copy as is.** Same secrets rules (`JWT_*`, `COOKIE_SECRET`, `MFA_ENCRYPTION_KEY`, proxy secret, `TRUST_PROXY`, `CLIENT_ORIGIN`) |
| `team` + `lib/constants/roles.ts` | **Copy, remap permissions** (§12) |
| `mail` (layout, service, templates) | **Copy**; replace restaurant templates with shop ones (§13) |
| `media` + `lib/image.ts`, `prepare-image.ts` (sharp, blur placeholder) | **Copy**; add the private-upload path |
| `newsletter` (subscribers, campaigns, automations, one-click) | **Copy** |
| `messages` (contact inbox) | **Copy** |
| `gallery` + admin `GalleryManager`, `QrCodes` | **Copy**; QR codes target the shop, a product or a collection |
| `overview` | **Rewrite** the metrics (§12) and reuse the charts/UI shell |
| `menu` (items, categories, variants, modifiers) | **Rewrite as `catalog`**. Reuse the modifier-group model for add-ons and the slug, text index and `checkMenuItem` validation style |
| `promotions` + `lib/promotions.ts` (scope, windows, timezone state machine) | **Extend into `discounts`**: keep the window/state logic, add fixed amount, BXGY and codes |
| `cart` | **Rewrite**: guest carts, variant lines, uploads |
| `orders` + `lib/ordering.ts` (`quote`, `currencyDecimals`, `toGatewayAmount`, `zonedToDate`, counters, idempotency key, HMAC checksum, history) | **Adapt**: new statuses, stock, discounts, zones, returns. Keep `PaymentGateway`, the reconciler, the idempotency index and the signed checksum |
| `settings` (opening hours) | **Adapt**: shop settings in the DB (LBP rate, store pickup hours, low-stock default, invoice counter) |
| `reservations`, nutrition, allergens, spice, dietary tags, `events` | **Drop** |
| `onboarding` (form → email with `<id>-config.json` → `new-site`) | **Copy**; new e-commerce questions (§17) |
| Client: config loader / `generate-css.ts` / theme tokens / navbar / footer / announcement bar / promo popup / hero / consent / cookie banner / legal pages / `StructuredData` / `seo.ts` / account pages / `WhatsAppOrder` | **Copy and adapt** |
| `scripts/new-site.ts`, `use-site.mjs`, `.private/` env generation, CHECKLIST | **Copy**; update the checklist (§17) |

---

## 3. Money & currency

- All amounts are **integers in minor units** (`PRICE_UNIT`, 100 for USD), as in the template. `toMinor` and `fromMinor` live in `lib/money.ts`. Never use floats in stored amounts.
- **Charge currency**: one per shop, `config.currency.primary.code` (default `USD`). Every price, discount, fee and order amount is in this currency.
- **Display currency**: optional secondary (`LBP`) with `roundTo` (e.g. 1,000 LBP). The **rate is stored in the DB** (`settings.exchangeRate`, with `updatedAt` and `updatedBy`) so admins can update it daily without a redeploy. `config.json` only says whether the secondary currency is shown and gives the initial rate.
- Orders **snapshot the rate** at placement (`order.exchange = { code, rate, roundTo }`). COD customers can pay in USD or LBP at that snapshot rate, and staff record what they received when they mark the order delivered.
- VAT: `config.pricing.vat = { rate, included }`, as in the template's `quote()`. VAT applies to goods + shipping after discounts. The shop's VAT number goes on invoices.

---

## 4. Catalog

### 4.1 Product
```
Product {
  _id, slug (unique, kebab), title (≤120), description (rich text: sanitized HTML subset), excerpt (≤300)
  status: 'draft' | 'active' | 'archived'
  categoryId (one, required) → Category
  brandId? → Brand
  collectionIds[] (manual collections only; rule collections are computed)
  tags[] (≤20, lowercase)
  options: [{ id, name (e.g. "Color"), values: [{ id, label, swatch?: hex | imageKey }] }]   // 0..3 options
  variants: Variant[]                                                                     // 1..100
  images: [{ key, alt, blur, width, height, optionValueIds[] }]                           // ≤20
  addOnGroups: [{ id, name, minSelect, maxSelect, options: [{ id, name, priceDelta, isAvailable }] }]  // template ModifierGroup
  upload?: { required: boolean, label, maxFiles (1..5) }
  leadTimeDays?: number (0..60)       // made-to-order: days until ready
  seo: { title?, description? }
  ratingAvg, ratingCount               // denormalized from approved reviews
  priceMin, priceMax, compareAtMax     // denormalized from active variants, for sorting/filters
  inStock: boolean                     // denormalized: any variant purchasable
  facetValues: string[]                // denormalized "Color:Red", "Size:M" for faceting
  publishedAt?, createdAt, updatedAt
}
```

### 4.2 Variant (embedded)
```
Variant {
  _id, sku (unique across the shop, sparse), barcode?
  optionValueIds: [id, id?, id?]        // one per option, in order; unique combination per product
  price, compareAtPrice?                // minor units; compareAt > price, else ignored
  weightGrams?                          // not used for fees in v1, kept for later
  inventory: { policy: 'deny' | 'continue' | 'untracked', onHand: int, lowStockAt?: int }
  isActive: boolean                     // disabled combinations
  position
}
```
- A product with no options has exactly one variant (the "default variant"), and the admin UI hides the variant grid.
- **Variant generation**: editing options regenerates the Cartesian product. Existing variants keep their `_id`, SKU and stock when their option-value combination survives. Removed combos are deleted only if no open order references them; otherwise they are set `isActive=false`. Adding a 4th option or going over 100 combos is rejected with a form error.
- **Validation** (in the `pre('validate')` style of `checkMenuItem`): option names are unique, values are unique per option, every active variant has a full unique combination, prices are integers, the SKU is unique (with a unique sparse index on `variants.sku`), at least one active variant exists, and `minSelect ≤ maxSelect ≤ options.length` for add-ons.
- **Images**: an image tagged with option value(s) shows when those values are selected. Fallback order: images matching the selected values → untagged images → all images. The first image is the product's cover.
- **Archived** products return 410 on their page and drop out of the sitemap. **Draft** products are visible only to staff, through a preview link.

### 4.3 Categories, collections, brands
- **Category**: flat. `{ slug, name, description, image, seo, sortOrder, isActive }`. Each product has exactly one. Pages: `/categories/<slug>`.
- **Collection**: `{ slug, name, description, image, seo, type: 'manual' | 'rule', rules?, sort, isActive }`. Rules are an AND of conditions over `categoryId`, `brandId`, `tags`, `price range`, `onSale`, `createdAt within N days`. Rule collections are evaluated as a Mongo filter at query time (no materialization). Pages: `/collections/<slug>`.
- **Brand**: `{ slug, name, logo, description, seo, isActive }`. Pages: `/brands/<slug>` and `/brands` (logo grid).

### 4.4 Listing, facets, search
- The listing endpoint serves category, collection, brand, search and "all" pages with filters: `brand[]`, `option values[]` (e.g. `Color:Red`), `price min/max`, `inStock`, `onSale`, `tags[]`. Sorts: featured (manual `sortOrder`), newest, price ↑/↓, best selling (30-day units, denormalized nightly), rating.
- **Facets**: one `$facet` aggregation over the filtered set returns counts for brands, each option's values (from `facetValues`), and the price range. At ≤5,000 products, with indexes on `status`, `categoryId`, `brandId`, `collectionIds`, `facetValues`, `priceMin` and `tags`, this stays well under 100 ms.
- **Pagination**: page-number pagination (SEO-friendly, `?page=2`, 24 per page). Max page size 48.
- **Search**: Mongo text index on `title` (weight 10), `tags` (5), brand name (denormalized `brandName`, 5) and `description` (1), with a prefix `regex` fallback on `title` for 1–2-character queries. The search page is `noindex`.
- **Effective sale prices** are not stored on products. Listing prices come from a cached **active-sales snapshot** (§6.5) applied in memory to the result page.

---

## 5. Cart

- **Identity**: carts are keyed by `ownerKey`. Signed-in users get `u:<userId>`. Guests get `g:<random 128-bit id>`, set in an httpOnly, signed, SameSite=Lax cookie `mesa_cart` (180 days).
- **On sign-in**: merge the guest cart into the user cart. Identical lines (same variant + add-ons + no upload) add their quantities, clamped to the max; the guest cart is then deleted. This is idempotent, because merging an already-merged cart does nothing.
- **Line**: `{ _id, productId, variantId, addOnOptionIds[], uploadIds[], quantity (1..MAX_LINE_QUANTITY=20), addedAt }`. Limits: 50 lines per cart. A line stores **no prices**.
- **Guest cart TTL**: 30 days since `updatedAt` (TTL index). User carts don't expire.
- **View** (`GET /cart`): reprices every line from the live catalog plus active sales, and flags each line as `ok | price_changed | low_stock (only N left) | unavailable | removed`. Unavailable lines stay in the cart but block checkout until removed.
- **Mutations** return the full repriced cart. The client uses TanStack Query with optimistic quantity updates and keeps the cart count in the navbar (template `CartButton`).
- **Coupon** is stored on the cart (`couponCode`) and re-validated on every view.

---

## 6. Discounts

### 6.1 Types
| Kind | Trigger | Effect |
|---|---|---|
| **Sale** (automatic) | Always on within schedule | `%` (1–90) or fixed amount off each unit of in-scope variants, with optional `roundTo` (template steps). Shows a strikethrough price everywhere |
| **BXGY** (automatic) | Cart has ≥ X qualifying units | Y units of the "get" scope at `%` off (100 = free). Repeats `maxApplications` times (default 1). Applied at cart/checkout; the product page shows a badge ("Buy 2 get 1 free") |
| **Code** | Customer enters code | One of: `%` off subtotal, fixed off subtotal, free shipping. Optional min subtotal, scope (all / categories / collections / brands / products; the discount applies only to in-scope lines), start/end, `usageLimit`, `perCustomerLimit` (by user id or, for guests, by normalized email *and* phone), `firstOrderOnly` |

All of them share the template's scheduling: `startsAt`, `endsAt`, weekly `windows`, `timezone`, `isActive`, and the state machine (`running | waiting | scheduled | paused | ended`), copied from `lib/promotions.ts`. Scope can target `all | categories | collections | brands | products` with `excludedProductIds`.

### 6.2 Stacking algorithm (deterministic, `lib/discounts.ts`, shared by client display and server)
1. **Base**: unit price = variant price + add-on deltas.
2. **Per line, best automatic sale**: compute each running sale that applies to the line. Take the one with the **largest saving** (ties → lowest `_id`). Sales don't stack, and sales apply to the variant price only, not to add-ons.
3. **BXGY**: for each running BXGY rule, consider the lines that are in its scope and have **no sale applied**. Expand them into units, give away the **cheapest** qualifying units, and repeat up to `maxApplications`. When one line could get either a sale or a BXGY, evaluate both outcomes for the affected lines and keep the one with the larger total saving. Brute force is bounded: at most 3 running BXGY rules are allowed, enforced on save.
4. **Discounted subtotal** = sum of lines after steps 2–3.
5. **One code**: applied to the in-scope part of the discounted subtotal. A fixed amount is capped at that part. A code amount is spread across in-scope lines in proportion to their value (largest-remainder rounding), so returns and edits refund the right share.
6. **Free-shipping code**: sets the shipping fee to 0, and combines with everything (it still counts as "the one code").
7. Shipping → VAT → total, via `quote()`.

Every applied discount is snapshotted on the order: `{ discountId, kind, name, code?, amount, lineAllocations[] }`.

### 6.3 Usage counting (the hard part)
- Codes have `usedCount`. The `discount_redemptions` collection holds `{ discountId, orderId, customerKey, at, status: 'held' | 'final' | 'released' }`.
- At order placement, inside the same transaction as stock (§8.2): atomically `$inc usedCount` with the condition `usedCount < usageLimit` and insert the redemption. Per-customer limits are checked by counting `held|final` redemptions for that customer key.
- Cancelled or expired orders → redemption `released` and `usedCount -1`. Returns don't release the code.

### 6.4 Admin
`/admin/discounts`, a list with live state, plus a create/edit form per kind. Codes are uppercased and unique (case-insensitive), with a "generate random code" button. The edit page shows usage (orders, revenue, total discounted).

### 6.5 Active-sales snapshot
Running sales and BXGY rules (few, at most ~50) are loaded into an in-memory cache. The cache is rebuilt on any discount write and at each schedule boundary: the next start or end, computed with `nextWindowStart` from the template, and at least every minute. Storefront pages use ISR with tag `discounts` and are revalidated when the snapshot changes.

---

## 7. Checkout

Single page with these steps: contact → delivery method → address/zone → payment → review. Same overall structure as the template's `Checkout.tsx`.

### 7.1 Fields
- **Contact**: name, phone (required, normalized E.164 with Lebanon default `+961` via `lib/phone.ts`), email (required: needed for the order link and invoice). Signed-in users get these prefilled, plus the last address.
- **Guest**: an optional "Create an account" checkbox → after placing the order, send a set-password email (email verification included).
- **Delivery**: a zone `select` (from config), then street, building, floor, apartment, directions, and an optional Google Maps link/pin. **Pickup**: shows the shop address, pickup hours and instructions.
- **Notes**: order note (≤500).
- **Payment**: the methods allowed for this cart (§9.4 rules can hide COD).

### 7.2 Quote and confirmation
- `POST /checkout/quote { address/zone, method, code? }` → full `Quote` (lines, sales, BXGY, code, shipping, VAT, total, `estimatedReadyDate`, warnings) plus a **`quoteHash`** (HMAC over the canonical quote: line ids, unit prices, discounts, fee, total).
- `POST /orders { …checkout, quoteHash, idempotencyKey }`: the server recomputes the quote. If the hash differs, it returns **409 `quote_changed`** with the new quote, and the UI shows "Prices or availability changed: please review" and re-enables the button. This is new; the template's checksum signs the stored order instead.
- `idempotencyKey` is a UUID generated when the checkout page loads, with a unique index on `(ownerKey, idempotencyKey)`, as in the template. Retries return the same order.
- **Estimated ready date**: `max(leadTimeDays over lines)` business days from today in shop time (closed days come from `settings.workingDays`). Delivery ETA = ready date + zone ETA. It is shown in checkout, the confirmation and emails.

### 7.3 Order-via-WhatsApp (alternative)
The cart and product page get an "Order on WhatsApp" button (when `business.whatsapp` is set). It opens `wa.me/<shop>` with the prefilled lines (name, variant, qty, unit price), subtotal, a link to the cart and the customer's name if known. No order is created; staff create one by hand if they want (admin "New order", §12.4). This is the template's `WhatsAppOrder` adapted.

---

## 8. Stock

### 8.1 Model
- `variant.inventory.onHand` is the only stock number. **Available = onHand** (orders decrement it at placement, so it already excludes reserved stock).
- `policy`:
  - `deny`: can't buy beyond `onHand`. At 0 the product shows **Sold out**, plus the back-in-stock form.
  - `continue`: can go negative (backorder). Product page: "Available on backorder". Orders with backordered units get the flag `hasBackorder` and show in the admin.
  - `untracked`: no count. Made-to-order products default to this.
- The shop default policy comes from `config.inventory.defaultPolicy` (default `deny`), and the default low-stock threshold from `config.inventory.lowStockAt` (default 3).

### 8.2 Reservation at placement (the hard part)
Placement runs in a **MongoDB transaction** (Atlas replica set, `session.withTransaction`):
1. For each line with policy `deny`: `updateOne({ _id: productId, variants: { $elemMatch: { _id: variantId, 'inventory.onHand': { $gte: qty } } } }, { $inc: { 'variants.$.inventory.onHand': -qty } })`. If `matchedCount === 0`, abort → **409 `out_of_stock`** with the lines that failed and the current available counts.
2. `continue`: unconditional `$inc -qty`. `untracked`: no-op.
3. Insert `stock_movements` rows (`{ variantId, productId, sku, delta, reason: 'order', orderId, onHandAfter, by }`).
4. Code redemption (§6.3).
5. Insert the order and bump the counter.
6. Commit. Then update the denormalized `inStock`, `facetValues` and `priceMin` **after** commit (a cheap single-product recompute) and emit `stock.changed` for back-in-stock and low-stock checks.

Lines of the same variant that differ by add-ons/uploads are **summed per variant** before step 1. Variants are decremented in sorted order to avoid write conflicts between transactions. On `TransientTransactionError`, `withTransaction` retries.

### 8.3 Release
These events restore stock with a `+qty` movement (`reason: 'cancel' | 'expire' | 'edit' | 'return'`), in a transaction with the order status change, and only once. The guard is a conditional update on the order's status (`findOneAndUpdate({ _id, status: <expected> })`), so a double click or a job racing a staff action can't restock twice:
- order cancelled (by staff, customer or job) before shipping
- online payment failed or abandoned (`awaiting_payment` expires after 30 min)
- transfer unpaid after the window (48 h default)
- order edit removing or reducing lines
- return with `restock: true`

### 8.4 Manual adjustments
In admin, on a product's variant grid: "Adjust stock" (± with reason `restock | correction | damaged | other` + note) or "Set count" (writes a movement of the difference). The stock movement log can be viewed per product and globally, filtered by reason, SKU and date.

### 8.5 Alerts
- **Low stock**: when a tracked variant's `onHand` crosses down to ≤ its threshold, it appears in the admin "Low stock" badge/list and in the daily digest email to users with `catalog:manage`.
- **Back in stock**: a customer leaves their email on a sold-out variant (`stock_subscriptions { variantId, email, createdAt, notifiedAt }`; rate-limited; one per email per variant; double opt-in not required, only an unsubscribe link). When the variant becomes purchasable, everyone subscribed gets one email, and `notifiedAt` is set so it never sends twice.

---

## 9. Payments

### 9.1 Methods (config `checkout.payments.methods`)
| Method | Flow | Order starts as |
|---|---|---|
| `cod` | Pay on delivery or pickup, in USD or LBP | `pending_confirmation` (§10) |
| `whish` | Redirect to/in Whish, webhook + reconciler | `awaiting_payment` → `confirmed` when paid |
| `transfer` | Show instructions from config (bank IBAN, OMT/Wish Money name+number…) with reference = order number. Optional proof upload by the customer (private upload, image/PDF) | `awaiting_payment`. Staff "Mark paid" → `confirmed` |

### 9.2 Gateway abstraction
Keep the template's `PaymentGateway` interface (`start`, `check`, `refund?`, `paymentIdFromWebhook?`) and `NoPaymentGateway`. **Whish** is the first implementation. Its API docs aren't available yet (the template is in the same state), so the adapter is built against the interface and finished when the docs arrive. Until then, `whish` is rejected by config validation unless `WHISH_*` env vars are set. The rules carry over from the template:
- The amount sent is `toGatewayAmount(total)`. The amount received is checked with `sameGatewayAmount`; a mismatch is logged, the order is flagged and **not** auto-confirmed.
- A webhook only tells the API *which* payment to `check()`. Status always comes from the gateway, never from the webhook body.
- The reconciler finds paid orders whose customer never came back.
- A payment that arrives **after** the order expired and was cancelled sets the order `paid_after_cancel`, raises an admin alert, and makes staff refund it or revive the order. Revival re-reserves stock and can fail if stock is gone.

### 9.3 Payment record (per order)
`payment: { method, status: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded', gatewayId?, attempts, amountPaid?, paidAt?, paidCurrency?, paidAmountInCurrency?, proofUploadIds[], refunds[{ id, amount, method: 'gateway' | 'cash' | 'transfer', at, by, reason }] }`.

### 9.4 COD rules (fraud)
`config.checkout.cod = { maxOrderTotal: 50000 /* $500 */, maxOpenPerPhone: 2, requireConfirmation: true }`
- COD is hidden when the total is over `maxOrderTotal`.
- COD is refused if the phone has ≥ `maxOpenPerPhone` COD orders in `pending_confirmation | confirmed | packed | shipped`.
- **Blocklist** (`blocked_contacts { phone?, email?, reason, by, at }`): a blocked phone or email can't use COD (online and transfer are still allowed). Staff block from an order ("Customer refused delivery" sets the order `refused` and offers "Block this phone"). Each customer's refused count is shown on their orders.
- These checks run at quote time and **again** at placement.

---

## 10. Orders

### 10.1 Statuses
```
awaiting_payment ──paid──▶ confirmed
pending_confirmation (COD) ──staff confirms──▶ confirmed
confirmed ──▶ packed ──▶ shipped ──▶ delivered
                       └─(pickup)──▶ ready_for_pickup ──▶ picked_up
any pre-shipped ──▶ cancelled
shipped ──▶ refused (COD refused at the door) ──▶ (stock returned when staff mark it received back)
delivered/picked_up ──▶ (returns recorded against the order; status stays, return records hold the detail)
```
- Each transition is a guarded conditional update and appends to `history[] { status, at, by, note }` (template `OrderEvent`).
- `confirmedAt`, `shippedAt` and `deliveredAt` are stored for analytics.
- COD `delivered`/`picked_up` → `payment.status = paid` with the received currency and amount (staff enter "Received 45 USD" or "Received 4,050,000 LBP").
- **Order number**: per-shop counter, starting at 1001, prefix from config (`#M1001`). Same `counters` collection as the template.

### 10.2 Shipping info
`shipping: { method: 'delivery' | 'pickup', zoneId, zoneName, fee, address?, courier?, trackingNumber?, trackingUrl?, estimatedReadyDate, estimatedDelivery: [from, to] }`. Courier and tracking are entered when the order is marked `shipped` (optional). The customer gets an email at confirmed, shipped (with tracking) and delivered / ready for pickup.

### 10.3 Snapshot
Lines snapshot everything needed later even if the product is deleted: `productId, variantId, sku, title, variantTitle ("Red / M"), image, addOns[{ name, priceDelta }], uploads[{ id, name }], quantity, unitBase, unitPrice (after sale), saleId?, bxgyDiscount, codeAllocation, lineTotal, leadTimeDays, backordered`. `amounts`: `subtotal, salesSavings, bxgyDiscount, codeDiscount, shippingFee, shippingWaived, vat, vatIncluded, vatRate, total, refunded`. The template's HMAC `checksum` over the stored order is kept, so tampering in the DB is detectable.

### 10.4 Customer views
- Account → Orders (active and past, as in the template) with order detail, the timeline, tracking and an invoice link.
- **Guest**: the confirmation email links to `/orders/<number>?t=<token>`, where `token` is 32 random bytes and only its SHA-256 is stored. `/track` asks for order number + email *or* phone (rate-limited 10/h per IP, constant-time compare). Success sets a short-lived signed cookie for that order only.
- **Claiming**: when a user verifies an email, guest orders with that email are attached (`userId` set). Orders matched only by phone are not attached.
- **Customer cancel**: allowed while `pending_confirmation` or `awaiting_payment`. For `confirmed`, the customer has to ask the shop.

### 10.5 Staff order edits (before `shipped`)
Allowed: change quantity, remove a line, swap a variant (same product), add a line, change the zone/address/fee, change or remove the code, and add a manual discount (fixed, with a reason).
- Everything runs in a transaction: stock deltas (with the same conditional decrement for increases; the edit fails if stock is short), movements with reason `edit`, re-quote, a new checksum, `editedAt`, and a history entry describing the diff.
- **Online-paid orders**: if the new total is lower → refund the difference through the gateway, or record it as a cash/transfer refund. If the new total is higher → **blocked** ("Create a separate order for the extra items").
- The customer is emailed "Your order was updated", with the diff.
- Sales are **not** re-evaluated on edit. Existing lines keep their snapshot prices, and new lines get today's prices.

### 10.6 Returns (admin-handled)
`returns` collection: `{ orderId, number (R-1001-1), lines[{ orderLineIndex, quantity, restock }], refund: { amount, method: 'gateway' | 'cash' | 'transfer' | 'none' }, reason, note, by, at }`.
- Quantities can't exceed what was delivered minus what was already returned.
- The suggested refund = returned share of the line totals (including their code allocation) + VAT. Shipping is refunded only if staff tick it. Staff can override the amount (≤ refundable remaining).
- Restocked lines → `+qty` movement `return`. A gateway refund goes through `gateway.refund` with an idempotency key `return:<id>`.
- Customer email: "Return recorded / refund issued".

### 10.7 Invoices & packing slips
- An **invoice number** is assigned when the order first becomes `confirmed`. It comes from a separate gapless counter `invoice` (`INV-2026-000123`, yearly reset optional in config). Invoices are never deleted. A cancelled confirmed order keeps its number and gets a printed "Cancelled" stamp. A full return issues a credit note `CN-…` from its own counter.
- Rendering: a print-styled Next page `/admin/orders/<id>/invoice` and a customer version `/orders/<number>/invoice`, both of which use the browser's Save as PDF. There's no server PDF library in v1. Contents: shop legal name, address, VAT number (config `business.legal`), customer, lines, discounts, VAT breakdown, totals in USD, plus the LBP equivalent at the snapshot rate when the secondary currency is enabled.
- **Packing slip**: `/admin/orders/<id>/packing-slip`, with no prices, lines + SKUs + add-ons + a list of uploaded files + the customer note + the address. Bulk printing of selected orders is supported.

---

## 11. Shipping

`config.shipping`:
```
{
  delivery?: {
    zones: [{ id, name, fee, freeOver?, minimumOrder?, etaDays: [min, max], isActive }],
    defaultFreeOver?
  },
  pickup?: { address, instructions, hours: <opening-hours format from template>, etaHours: [min,max] }
}
```
- At least one of delivery or pickup is required. Zone ids are unique (template `uniqueIds`).
- Fee = zone fee, or 0 when the discounted subtotal ≥ the zone's `freeOver ?? defaultFreeOver`, or 0 with a free-shipping code.
- Below `minimumOrder`, checkout is blocked with "Add $X more for delivery to <zone>".
- The cart and checkout show "$X away from free delivery" (template `toFreeDelivery`).
- Pickup → `ready_for_pickup` email with the address and hours. The pickup hours reuse the template's opening-hours editor (in DB settings, as in the template).

---

## 12. Admin

### 12.1 Roles & permissions (remapped from the template)
```
'orders:view'         see orders, customers on orders
'orders:manage'       confirm, pack, ship, deliver, cancel unpaid/COD, mark transfer paid, print slips
'orders:edit'         edit lines/prices, cancel paid orders, refunds, returns
'stock:adjust'        manual stock adjustments
'catalog:manage'      products, variants, categories, collections, brands
'discounts:manage'    sales, BXGY, codes
'reviews:moderate'    approve/reject/reply to reviews
'customers:view'      customer list, blocklist
'customers:manage'    block/unblock contacts
'content:manage'      banners, gallery, messages, newsletter, announcement
'analytics:view'      overview sales figures
'users:manage'        team
'settings:manage'     exchange rate, pickup hours, working days, invoice settings
```
- **staff**: orders:view, orders:manage, stock:adjust, customers:view
- **manager**: staff + catalog:manage, discounts:manage, reviews:moderate, customers:manage, content:manage, analytics:view
- **admin**: everything (adds orders:edit, users:manage, settings:manage)

2FA policy, team management and "promoting signs out" all work as in the template.

### 12.2 Admin navigation
Overview · Orders · Products (Products, Categories, Collections, Brands, Stock log) · Discounts · Customers · Reviews · Content (Banners, Gallery, Messages, Newsletter) · QR codes · Team · Settings.

### 12.3 Overview (rewrite)
For a date range (shop time zone): revenue (confirmed+ orders minus refunds), orders, AOV, units, conversion proxy (orders / carts created), top products and categories, sales by zone, payment-method split, COD refusal rate, revenue by day (chart), plus live lists: orders needing confirmation, transfers awaiting payment, low stock, pending reviews. Revenue figures need `analytics:view`.

### 12.4 Orders board
Tabs by status with counts. A **"Needs confirmation"** tab for COD shows a call button (`tel:`) and WhatsApp button for the phone, plus Confirm / Cancel / Refused-to-confirm. Also: search (number, name, phone, email, SKU), filters (method, payment status, zone, date, has backorder, has uploads), bulk actions (mark packed, print slips), and the order panel (template `OrderPanel` style) with the timeline, edits, returns, refunds, staff note and signed links to uploads. The template's live alerts carry over (poll every 15 s while the admin is open, sound + badge). "New order" (manual / WhatsApp orders) uses the same placement code path with `source: 'admin'` and payment method `cod` or `transfer`.

### 12.5 Products
List with filters (status, category, brand, stock state), bulk status change, and duplicate product. The edit page has these sections: basics, media (drag-sort, tag by option value, alt text), options & variants grid (inline price/compare/SKU/stock/policy/active; bulk set price by option value, e.g. "all XL +$5"), add-ons, made-to-order (upload, lead time), organization (category, brand, collections, tags), SEO (with a Google preview), and a stock log tab. Draft preview link. Image processing reuses the template `prepare-image` (client resize to WebP) + server sharp + blur placeholder.

### 12.6 Customers
A list of accounts plus guest customers (aggregated by email from orders), showing order count, total spent, last order and refused count. Block/unblock lives here. This is read-mostly; customers manage their own profiles.

### 12.7 Settings (DB)
Exchange rate (with history), pickup hours, working days and holidays (for lead time), low-stock digest recipients, new-order email recipients, WhatsApp alert toggle, and the next invoice number (only forward).

---

## 13. Notifications

**Customer emails** (template mail layout, shop branding): order received (COD: "we'll call to confirm"), transfer instructions + 24 h reminder, payment received, order confirmed, shipped (tracking), out for pickup / ready for pickup, delivered, cancelled (with reason), order updated (edit diff), return/refund recorded, back in stock, account emails (verification, reset, 2FA notices, as in the template). All of them link to the order page (guest token link for guests).

**Staff**:
- Admin live alerts (sound + badge).
- A new-order email to `settings.orderEmailRecipients`.
- **WhatsApp via CallMeBot**: `WHATSAPP_ALERT_RECIPIENTS="<phone>:<apikey>,…"` on Render. Each owner activates the bot once. The message reads "New order #M1042 · $86.50 · COD · Beirut · 3 items" + an admin link. Delivery is best-effort: one attempt, a 5 s timeout, failures logged, never blocks placement. Sent after commit through the outbox (below).
- Daily low-stock digest.

**Outbox**: side effects after placement and status changes (emails, WhatsApp, stock events) are written as `outbox` documents **in the same transaction** as the order change, and a 10 s poller sends them with retries (max 5, exponential backoff) and an idempotency key per message. That way a crash after commit never loses an email, and a retry never sends one twice.

---

## 14. Customers: accounts, wishlist, reviews

- **Accounts**: template auth: email + password, Google, verification, optional 2FA for customers, sessions. Account pages: profile, addresses (≤10, one default), orders, wishlist, reviews, security, newsletter.
- **Wishlist**: signed-in users store it in the DB (`wishlists { userId, productIds[] ≤ 200 }`). Guests keep it in `localStorage` (wrapped in try/catch), merged into the account on sign-in. A heart on cards and the product page, and an `/account/wishlist` page. Items that are sold out or archived are flagged.
- **Reviews**: `reviews { productId, userId, orderId?, rating 1..5, title ≤80, body ≤2000, photos? (no, v1), status: 'pending' | 'approved' | 'rejected', verifiedBuyer, reply?: { body, by, at }, createdAt }`.
  - Any **signed-in** user can review, once per product (unique `(productId, userId)`, editable; an edit resets it to pending).
  - `verifiedBuyer` = the user has a `delivered`/`picked_up` order containing the product, computed on create.
  - Staff approve/reject/reply. Only approved reviews show and count toward `ratingAvg/ratingCount`, which are recomputed on each moderation.
  - A "Write a review" link appears in the delivered email and in the account order detail.
  - The product page shows the rating summary, a distribution bar, and a list sorted by newest/highest/lowest with a filter for verified purchases only. Reviews are paginated, 10 per page.

---

## 15. Site config (`config.json`)

Same mechanics as the template: strict zod schema in `client/config/schema.ts`, `generate-css.ts` theme tokens, `SECTION_VARIANTS`, pages built from sections, contrast checks, unique ids, helpful error messages. **Kept from the template**: `brand`, `theme`, `layout` (navbar, footer, announcement bar, promo popup), `seo`, `locale` (`language: "en"`, `direction` kept for RTL readiness), `integrations` (analytics behind consent, newsletter provider), `legal`, `business` (address, geo, phone, email, socials, whatsapp; adds `legal: { companyName, vatNumber, registration? }`). **Removed**: `menu`, `reservations`, `ordering`, restaurant structured-data types, opening hours as the business focus.

**New / changed**:
```jsonc
{
  "currency": { "primary": { "code": "USD" }, "secondary": { "enabled": true, "code": "LBP", "initialRate": 89500, "roundTo": 1000 } },
  "pricing": { "vat": { "rate": 0.11, "included": true }, "showCompareAt": true },
  "inventory": { "defaultPolicy": "deny", "lowStockAt": 3, "showLowStockBelow": 5, "hideSoldOut": false },
  "catalog": { "pageSize": 24, "defaultSort": "featured", "facets": ["brand", "options", "price", "inStock"], "swatchOptions": ["Color"] },
  "checkout": {
    "guestCheckout": true,
    "orderNumberPrefix": "M",
    "payments": {
      "methods": ["cod", "transfer", "whish"],
      "transfer": { "instructions": ["Bank: …", "IBAN: …", "OMT / Wish Money: … (name, number)"], "holdHours": 48, "reminderHours": 24 },
      "onlineHoldMinutes": 30
    },
    "cod": { "maxOrderTotal": 500, "maxOpenPerPhone": 2, "requireConfirmation": true }
  },
  "shipping": { "delivery": { "zones": [ … ] , "defaultFreeOver": 100 }, "pickup": { … } },
  "invoices": { "prefix": "INV", "yearlyReset": true },
  "features": { "wishlist": true, "reviews": true, "backInStock": true, "whatsappOrder": true, "newsletter": true }
}
```
Amounts in `config.json` are in **major units** (like the template's `amount`) and converted with `toMinor` at load. Cross-field checks: payment methods need their settings (transfer needs instructions; `whish` needs env); at least one shipping method; zone ids unique; `cod.maxOrderTotal > 0`.

### 15.1 Pages & sections
`pages`: `home` (required), `shop` (all products), `about`, `contact`, `faq`, `gallery`, plus system routes that can't be disabled: product, category, collection, brand, search, cart, checkout, account, track, legal.

`SECTION_VARIANTS` (new + kept):
```
hero:              fullscreen | video | slider            (kept)
productRail:       grid | carousel | featured-large       props: source = collection:<slug> | category:<slug> | brand:<slug> | new | bestsellers | on-sale, limit
collectionTiles:   grid | carousel | mosaic               props: collectionSlugs[]
brandStrip:        logos | marquee                        props: brandSlugs[] | "all"
promoBanner:       split | full | countdown               props: from DB banner id (content editable in admin, schedule-able)
uspStrip:          icons | inline                         props: items[{icon,title,text}]
reviews:           carousel | grid                        (latest approved, ≥4★)
about:             split | stacked                        (kept)
faq:               accordion | columns                    (kept)
newsletter:        simple | split                         (kept)
photoReel:         marquee | polaroids                    (kept)
gallery:           masonry | grid                         (kept)
contact:           split | simple                         (kept)
marquee:           ribbon | outline                       (kept)
stats:             inline | cards                         (kept)
pageHeader:        image | simple                         (kept)
```
Product-page layout variant: `config.productPage = { gallery: "thumbs-left" | "thumbs-below" | "stacked", sticky: true, showSku: false, tabs: ["description", "shipping", "reviews"] }`. Product card variant: `config.productCard = { style: "minimal" | "bordered" | "overlay", imageRatio: "1:1" | "4:5" | "3:4", showSecondImageOnHover: true, quickAdd: true }`.

**Banners** (`promoBanner` content, hero slides) live in the DB under Content, so shops can change campaigns without a deploy. The config section only places them.

---

## 16. SEO

- **Routes**: `/products/<slug>`, `/categories/<slug>`, `/collections/<slug>`, `/brands/<slug>`, `/shop`. Changing a slug writes a `redirects { from, to }` entry → 308.
- **Metadata**: the template `seo.ts` (title template, OG, Twitter, verification, noindex for non-production). Product OG uses the cover image. The canonical is the product URL **without** `?variant`. Filtered and sorted listing URLs canonicalize to the unfiltered page 1… except `?page=N`, which is self-canonical. Search, cart, checkout, account and track are `noindex`.
- **JSON-LD**: `Organization` / `OnlineStore` + `WebSite` with `SearchAction` on home. `ProductGroup` (`productGroupID`, `variesBy`) with each variant as `Product` + `Offer` (`price`, `priceCurrency`, `availability` from policy/stock: InStock, OutOfStock, BackOrder, MadeToOrder, `itemCondition` New, `sku`, `gtin` if barcode), `brand`, `AggregateRating` + up to 5 `Review` when rating count ≥ 1, `shippingDetails` (Lebanon, zone min/max fee), `hasMerchantReturnPolicy` from config legal. `BreadcrumbList` on product and listing pages. `ItemList` on collections.
- **Sitemaps**: `sitemap.ts` split by type (products, categories, collections, brands, pages), active only, with `lastModified` from `updatedAt`, plus image sitemap entries for product cover images. `robots.ts` from the template.
- **Performance**: product and listing pages use ISR, revalidated by tags (`product:<id>`, `catalog`, `discounts`) on admin writes. Images use `next/image` + blur from the DB. LCP image is preloaded.

---

## 17. Onboarding & new shop setup

- **Form** at `mesa-template.store/start` (or the e-commerce equivalent, `ONBOARDING_ENABLED=true` only there): brand, colors/logo, contact and business legal info, VAT, categories they sell, shipping zones and fees, pickup address, payment methods (transfer details), COD limits, sections they like (with previews), domain. It produces `<id>-config.json`, validated by the same zod schema, and emails it (template flow, CallMeBot notify to MESA).
- `npm run new-site -- <file> [--slug --domain --api]` → `sites/<slug>/config.json`, `.private/<slug>/{api.env, web.env, CHECKLIST.md}`, with generated secrets as in the template.
- **CHECKLIST** additions: create the Atlas DB user; **confirm the cluster supports transactions** (Atlas replica set: yes; required); set `WHATSAPP_ALERT_RECIPIENTS`; set `WHISH_*` if used; create the admin (`npm run create-admin`); seed the categories from the onboarding; add products (or have the shop add them); set the exchange rate; place test orders: COD → confirm → ship → deliver; transfer → mark paid; transfer → expire; edit; return; code; BXGY; out-of-stock race (two browsers buying the last unit).
- `npm run seed-demo` loads a demo catalog (≈40 products with options) for the demo shop and previews.

---

## 18. Security (on top of everything inherited from the template)

- **Price/discount integrity**: the client never sends prices. The server always recomputes from the catalog. Quote hash + idempotency key + signed order checksum.
- **IDOR**: order access by owner `userId`, a guest token (hash compare) or a tracking cookie scoped to one order. Uploads are accessed only through admin signed URLs (5 min) or by the uploader's cart owner key before ordering.
- **Uploads**: MIME sniffed server-side (magic bytes), not trusted from the header. Images re-encoded with sharp (strips EXIF/payloads). PDFs are stored as is, served with `Content-Disposition: attachment` from S3 and never rendered inline from the shop origin. Size checked before buffering (multer limits). Per-owner quota: 20 uploads per day.
- **Rate limits** (template throttler + client-IP logic): add-to-cart, quote, place order (5/min per owner key + IP), code attempts (10/h per owner key, to stop enumeration), track-order lookups, back-in-stock subscribe, review create.
- **Mass assignment**: DTOs with whitelisting (`forbidNonWhitelisted`). Admin product writes go through DTOs that exclude denormalized fields (`ratingAvg`, `inStock`, `facetValues`, `priceMin`…).
- **Rich text**: product descriptions are sanitized server-side to an allowlist (p, ul, ol, li, strong, em, a[href http/https/mailto], h3, h4, br) on save.
- **Admin money actions** (refund, edit of a paid order, mark transfer paid, exchange rate) are logged with user, IP and before/after in an `audit_log` collection.
- Run the security-audit skill before the first client launch, as with the template.

---

## 19. Data model summary (MongoDB, per-shop DB)

| Collection | Key indexes |
|---|---|
| `users`, `sessions`, `login_attempts`, `mfa_challenges`, `trusted_devices`, `password_resets`, `email_verifications` | as in the template |
| `products` | `slug` unique; `variants.sku` unique sparse; `{status, categoryId, sortOrder}`; `{status, brandId}`; `{status, collectionIds}`; `{status, facetValues}`; `{status, priceMin}`; `{status, publishedAt}`; text (`title`, `tags`, `brandName`, `description`) |
| `categories`, `collections`, `brands` | `slug` unique; `{isActive, sortOrder}` |
| `carts` | `ownerKey` unique; TTL on `expiresAt` (guest only) |
| `uploads` | `{ownerKey, createdAt}`; `{attachedOrderId}` sparse |
| `orders` | `number` unique; `{ownerKey, idempotencyKey}` unique; `{userId, createdAt}`; `{status, createdAt}`; `{'customer.phone', status}`; `{'customer.email'}`; `{'payment.gatewayId'}` sparse; `{status, holdExpiresAt}`; `guestTokenHash` sparse; `invoiceNumber` unique sparse |
| `returns` | `{orderId}`; `number` unique |
| `stock_movements` | `{productId, at}`; `{variantId, at}`; `{reason, at}` |
| `stock_subscriptions` | `{variantId, email}` unique; `{variantId, notifiedAt}` |
| `discounts` | `code` unique case-insensitive collation, sparse; `{kind, isActive, endsAt}` |
| `discount_redemptions` | `{discountId, customerKey, status}`; `{orderId}` |
| `blocked_contacts` | `phone` unique sparse; `email` unique sparse |
| `reviews` | `{productId, userId}` unique; `{productId, status, createdAt}`; `{status, createdAt}` |
| `wishlists` | `userId` unique |
| `banners` | `{placement, isActive, startsAt}` |
| `counters` | `_id` (`order`, `invoice`, `creditNote`, `return`) |
| `outbox` | `{status, nextAttemptAt}`; `idempotencyKey` unique |
| `redirects` | `from` unique |
| `settings` | single doc |
| `audit_log` | `{at}`; `{entity, entityId}` |
| `subscribers`, `campaigns`, `messages`, `gallery_photos` | as in the template |

All money fields are integers (validator `Number.isInteger`, as in the template). Schemas enforce invariants (enums, min/max, uniqueness). Services don't re-check what the schema guarantees.

---

## 20. API surface (`/api/v1`)

Public / customer:
```
GET  /catalog/products?category&collection&brand&q&filters&sort&page     listing + facets
GET  /catalog/products/:slug                                              product + reviews summary
GET  /catalog/categories | /collections/:slug | /brands | /brands/:slug
GET  /cart                  POST /cart/lines   PATCH /cart/lines/:id   DELETE /cart/lines/:id
POST /cart/code             DELETE /cart/code
POST /uploads               (multipart; cart owner)       DELETE /uploads/:id
GET  /checkout              POST /checkout/quote
POST /orders                GET /orders (mine)   GET /orders/:number (owner or token)
POST /orders/:number/cancel           POST /orders/:number/transfer-proof
POST /orders/track          (number + email|phone)
POST /stock-subscriptions
GET/POST/PATCH /reviews ...           GET/PUT /wishlist
POST /payments/whish/webhook
(+ auth, account, 2FA, newsletter, contact, onboarding: as in the template)
```
Admin (permission-guarded): `/admin/products…`, `/admin/categories…`, `/admin/collections…`, `/admin/brands…`, `/admin/stock/{adjust,movements,low}`, `/admin/discounts…`, `/admin/orders…` (`/:id/{confirm,pack,ship,deliver,cancel,refuse,mark-paid,edit,refund,returns,invoice,packing-slip}`), `/admin/customers…`, `/admin/blocklist…`, `/admin/reviews…`, `/admin/banners…`, `/admin/settings…`, `/admin/overview`, `/admin/team…`, `/admin/uploads/:id/url` (signed), plus the template's gallery, messages and newsletter admin.

---

## 21. Milestones

1. **Foundation**: copy auth/2FA/team/mail/media/settings/site-config tooling. New config schema (§15) and `new-site`. Theme and layout shell. Demo site.
2. **Catalog**: products/options/variants/images/add-ons, categories/collections/brands, admin editors, storefront listing + facets + search + product page, ISR tags.
3. **Cart & checkout (COD + pickup/delivery zones)**: guest carts + merge, quote hash, transactional placement with stock, order emails, outbox, admin orders board with COD confirmation, COD limits/blocklist.
4. **Stock tooling**: movements log, adjustments, low-stock, back-in-stock.
5. **Discounts**: sales (port promotions), BXGY, codes + redemptions, stacking engine with unit tests.
6. **Transfer payments, edits, returns, invoices/packing slips**, expiry jobs.
7. **Wishlist, reviews, SEO** (JSON-LD, sitemaps, redirects), sections set, WhatsApp order + CallMeBot alerts, overview analytics.
8. **Whish adapter** (when docs arrive), onboarding form, security audit, launch checklist with the first client.

**Must-have tests** (where bugs cost money): the discount engine (`lib/discounts.ts`: stacking, BXGY cheapest-unit selection, code allocation rounding), `quote()`, concurrent placement on the last unit (two parallel requests → exactly one succeeds), release idempotency (cancel twice → one restock), the code `usageLimit` race, order edit stock deltas, return refund math, expiry job vs. late payment, and guest-cart merge.

---

## 22. Open questions

1. **Whish API**: the docs are still pending. The flow (redirect vs. embedded), the webhook signature and refund support need confirming.
2. **Zones in config**: changing a fee needs a redeploy (accepted for v1). Revisit if shops ask to edit zones themselves.
3. **LBP cash change**: the template supports "change for" on COD. Should it carry over (customer says "I'll pay with $100")? Default: yes, as an optional field.
4. **Invoice legal requirements in Lebanon** (Arabic fields, MoF format) aren't verified. Confirm with the first client's accountant before launch.
5. **CallMeBot reliability**: if alerts prove flaky, the WhatsApp Cloud API is the upgrade path; the outbox already makes switching easy.
6. **Review photos** and customer-initiated returns are deferred. Decide after the first clients.
