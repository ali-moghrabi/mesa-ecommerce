# MESA E-commerce

A customizable online-store template: one codebase, one `config.json` per shop.
See [SPEC.md](SPEC.md) for the product and [PLAN.md](PLAN.md) for the milestones.

## Apps

| | Stack | Dev |
|---|---|---|
| `client/` | Next.js 16 (App Router, Cache Components), React 19, Tailwind 4 | `npm run dev` → http://localhost:3000 |
| `server/` | NestJS 11, MongoDB (Mongoose 9, **replica set required**) | `npm run start:dev` → http://localhost:8000/api/health |

## Client

```bash
cd client
npm install
MESA_SITE=demo npm run dev        # which shop: sites/<slug>/config.json (default: demo)
npm run typecheck && npm run lint && npm test
npm run check-config              # validates every site with the storefront AND the API schema
npm run new-site -- <config.json> # new shop: sites/<slug>/ + .private/<slug>/{web.env, api.env, CHECKLIST.md}
```

- `/design` is the living style guide (tokens, buttons, forms, badges, product cards) for the current shop.
  Hidden in production builds unless `MESA_DESIGN_PAGE=on` at build time.
- `scripts/use-site.mjs` runs before dev/build/test: it copies the site's config to `config/config.json`,
  its `public/` to `public/site/`, and selects the font pair in `config/fonts.ts` (all generated, git-ignored).

## Server

```bash
cd server
npm install
cp .env.example .env              # fill in the values (see the comments in the file)
npm run start:dev
npm run lint && npm test && npm run test:e2e   # e2e boots the real app on an in-memory replica set
npm run create-admin -- owner@shop.com          # first admin account (prints a one-time password)
```

Jest runs with `--experimental-vm-modules` because `@nestjs/config` and `@nestjs/mongoose` v12 are ESM-only.

## Whole stack on one machine

No Atlas or Docker needed: `npm run dev:db` starts a local single-node replica set (data kept in
`server/.dev-db`, git-ignored) and prints the `MONGODB_URI` to use.

1. `cd server && npm run dev:db` (leave it running)
2. In `server/.env`: that `MONGODB_URI`, the four secrets, `AWS_REGION` / `S3_BUCKET` / `MEDIA_BASE_URL`
   (any values work until you upload images), `PASSWORD_BREACH_CHECK=off` if offline. Then `npm run start:dev`.
3. `npm run create-admin -- you@example.com`
4. In `client/.env.local`: `API_URL` and `NEXT_PUBLIC_API_URL` = `http://localhost:8000/api/v1`,
   `IRON_SESSION_PASSWORD`, and `API_PROXY_SECRET` = the API's `INTERNAL_PROXY_SECRET`. Then `npm run dev`.
5. Without `SMTP_HOST`, emails (verification links, password resets) are printed in the API log.

Team roles must turn on two-step sign-in before the admin opens (set `MFA_REQUIRED_ROLES=none` only for demos).
