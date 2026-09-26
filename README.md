# The One Print Hub

A 3D-printing storefront built with React, TypeScript, Vite, Tailwind CSS, Three.js, and Supabase. Customers can browse printed products, preview sample models in the interactive viewer, and request a custom quote.

## Requirements

- Node.js 20 LTS or newer
- npm
- A Supabase project for live catalog, settings, and inquiry storage (the app includes fallback catalog data)

## Setup

```powershell
npm ci
Copy-Item .env.example .env
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env`. The publishable key is intended for browser use; never put a Supabase service-role key in this app or any `NEXT_PUBLIC_` variable.

Run `supabase_schema.sql` in the Supabase SQL editor to create the tables. Configure Row Level Security policies in Supabase for every table; client-side admin visibility is not an authorization boundary.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Vite server at `http://localhost:6969/` |
| `npm run build` | Type-check and create the production bundle in `dist/` |
| `npm run preview` | Serve the production bundle locally |

Run `npm ci` in CI and deploy the generated `dist/` directory. Configure the hosting platform with the same Supabase environment variables at build time, and serve over HTTPS to enable PWA installation and service-worker features.

## Project Layout

- `src/components/` — storefront sections, modals, admin UI, and interactive 3D viewer
- `src/components/ui/` — shared buttons, cards, form controls, and badges
- `src/lib/` — Supabase client, fallback content, and shared helpers
- `src/types/` — application data contracts
- `public/` — PWA manifest, service worker, and static assets
- `supabase_schema.sql` — database table and policy setup

The admin email allowlist in `src/App.tsx` only controls client-side visibility. Enforce all privileged reads and writes with Supabase Auth and Row Level Security policies.