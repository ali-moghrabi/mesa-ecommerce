---
name: storefront-design
description: Design and animation rules for MESA storefront UI. Use for any page, component, animation or 3D work in client/.
---

# Look and feel

- Premium, editorial and modern: big type, generous whitespace, bold product photography,
  one strong accent per theme. Avoid generic template layouts and stock gradients.
- Everything themeable from the site config (colours, fonts, radius); no hard-coded brand colours.
- Mobile first: most shoppers are on phones. Design 390px wide first, then scale up.

# Motion (the `motion` package, import from "motion/react")

- Motion has a purpose: guide attention, confirm actions (add to cart, wishlist), show
  continuity (product card → product page with shared layout animations).
- Animate only transform and opacity. Keep it to 150–400ms with spring or ease-out.
- Respect prefers-reduced-motion (useReducedMotion): fall back to fades or no motion.
- Use LazyMotion + `m` components to keep the bundle small; no animation on first paint
  of the LCP element.

# 3D

- Only where it sells: a hero piece or the product viewer. Never on listing grids.
- Load it after the page is interactive: dynamic import with ssr:false, mount on
  visibility, show a static poster image first, so 3D never delays LCP.
- Models: GLB compressed with Draco/Meshopt, textures in KTX2/WebP, under 2 MB each.
- R3F: frameloop="demand", dpr capped at [1, 1.5], pause when off-screen; drop 3D for
  the poster on low-end devices (navigator.hardwareConcurrency <= 4 or saveData).

# Performance budget (must pass before a page is done)

- LCP < 2.5s, INP < 200ms, CLS < 0.1 on a mid-range phone.
- First-load JS for storefront pages under ~170 KB gzipped; heavy parts lazy-loaded.
- Images through next/image with sizes, AVIF/WebP, priority only on the LCP image.
- Server Components by default; "use client" only where there's interaction.
- Fonts via next/font, at most 2 families, display swap.

# Done means

- Screenshots at 390px and 1440px, light and dark, compared against the request.
- Lighthouse mobile performance ≥ 90 on home, listing and product pages; report the numbers.
