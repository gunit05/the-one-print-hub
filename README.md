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

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` and in your hosting provider's build environment. The publishable/anon key is intended for browser use; never put a Supabase service-role key in this app or any `VITE_` variable.

Run `supabase_schema.sql` in the Supabase SQL editor to create the tables, security policies, and the public `product-images` Storage bucket. The bucket allows public image reads; only explicitly assigned admins can upload, update, or delete images.

### Grant admin access by email

In the Supabase SQL Editor, grant access only to the exact email address you control (the user can sign in before or after this grant):

   ```sql
   INSERT INTO public.print_hub_admins (email)
   VALUES (lower(trim('you@example.com')))
   ON CONFLICT (email) DO NOTHING;
   ```

The `print_hub_admins` table has RLS enabled, and normal `anon`/`authenticated` users cannot read or modify its entries. Never grant admin based on user-editable metadata, a client-side flag, or an email domain. Admin access is checked by the database against the authenticated session email and enforced by RLS.

Use the `/admin` page with that email and its Supabase Auth password. To revoke access, delete the matching email row from `public.print_hub_admins`; to change the password, use Supabase Auth's password reset/admin controls. Do not add a production admin password to source code or frontend environment variables.

The SQL script is designed to be re-run for policy/bucket setup. Apply it to the correct Supabase project before deployment. Review Supabase Auth email/redirect settings and your production site's allowed redirect URLs before enabling sign-in.

### Store checkout and order handling

The storefront supports guest checkout with Cash on Delivery. The `place_print_hub_order` database function accepts only products in the Supabase catalog and calculates the item prices and shipping charge from database values; clients cannot choose the saved order total. It validates Indian mobile numbers and PIN codes, records orders in Supabase, and returns a private tracking code. Customers can track an order with that code without exposing their delivery address. Signed-in customers see their own order history; admins can update order status from the dashboard. Orders under ₹999 have ₹79 shipping; orders of ₹999 or more have free shipping.

Products added only to a browser's local catalog cannot be ordered until they exist in `public.products`. Public checkout creates COD orders only; no online payment is marked as paid or implied.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Vite server at `http://localhost:6969/` |
| `npm run build` | Type-check and create the production bundle in `dist/` |
| `npm run preview` | Serve the production bundle locally |

Run `npm ci` in CI and deploy the generated `dist/` directory. Configure the hosting platform with the same `VITE_` Supabase environment variables at build time, and serve over HTTPS to enable PWA installation and service-worker features.

## Project Layout

- `src/components/` — storefront sections, modals, admin UI, and interactive 3D viewer
- `src/components/ui/` — shared buttons, cards, form controls, and badges
- `src/lib/` — Supabase client, fallback content, and shared helpers
- `src/types/` — application data contracts
- `public/` — PWA manifest, service worker, and static assets
- `supabase_schema.sql` — database table and policy setup

The Supabase publishable key is public by design; database and Storage security depends on the RLS policies in `supabase_schema.sql`. Never deploy a service-role key to the browser.