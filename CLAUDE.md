# MESA E-commerce

A customizable online-store template, sold to many shops. One codebase,
one config per client (like mesa-template for restaurants: ../mesa-template).

## Structure

- `client/`: Next.js (App Router), React, Tailwind v4, the storefront + shop admin
- `server/`: NestJS API, MongoDB (mongoose), S3 for images
- Client calls the API at NEXT_PUBLIC_API_URL; auth uses cookie JWTs from the API

## Commands

- Client: `cd client && npm run dev` (port 3000), `npm run lint`, `npx tsc --noEmit`
- Server: `cd server && npm run start:dev` (port 8000), `npm run lint`, `npm test`

## Rules

- IMPORTANT: after changing code, run typecheck + lint for the app you touched and show the result
- Keep each file's line endings as they are (CRLF or LF)
- Never read, print or commit `.env` files; refer to env vars by name only
- Every new API route uses `@Authorize()` unless it is meant to be public
- Prices are integers in minor units (cents); never floats
- Reuse patterns from ../mesa-template (auth, 2FA, site config, orders, payments)
  before inventing new ones

## Workflow

- Big features: plan first (PLAN.md), then build one milestone at a time
- I will handle the commiting to github
