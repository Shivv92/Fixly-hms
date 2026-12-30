# Fixly HMS

Fixly Hospital Management System is a React application built with Vite.

## Run locally

```sh
pnpm install
pnpm dev
```

Copy `.env.example` to `.env.local` and add the Supabase Project URL and publishable (or legacy anon) key. Never put a Supabase `service_role` or secret key in this frontend.

## Supabase setup

1. In the Supabase Dashboard SQL Editor, run `supabase/migrations/20261230220000_hospital_workspaces.sql`. It creates the hospital workspace tables, signup provisioning trigger, guarded save functions, and row-level security policies.
2. In Supabase Authentication URL Configuration, set the site URL to `https://shivv92.github.io/Fixly-hms/` and allow that URL plus your local Vite URL (normally `http://localhost:5173/Fixly-hms/`) for redirects.
3. In the GitHub repository, add Actions repository variables named `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The Pages workflow injects them at build time.
4. Open the published app and create an owner account with an email, password, and hospital name. If email confirmation is enabled, confirm the address before signing in.

Each signup creates a separate hospital workspace. When a browser cache is not yet associated with that workspace, the app checks it against the cloud data and asks before importing or replacing any differing collections. Existing cloud collections are preserved unless the user explicitly confirms an import. Staff invitations and role management are not included yet.

## Production build

```sh
pnpm build
pnpm preview
```

## GitHub Pages

The app is published at <https://shivv92.github.io/Fixly-hms/>. Routes use URL hashes so pages such as Doctors also work when opened directly.

Every push to `main` builds the app and deploys it to GitHub Pages through GitHub Actions.

The site can be installed from a supported browser on desktop and mobile. On iPhone or iPad, use Safari's Share menu and choose **Add to Home Screen**. Authenticated hospital records synchronize through Supabase and are separated by hospital workspace. The service worker checks for new app files when the app is opened or focused; new files are used on the next launch or reload.

Set a hospital name and PNG, JPEG, or WebP logo in Settings, then select **Save branding** to apply them to the app UI, browser tab, and newly generated invoice PDFs. The shared static PWA manifest controls the installed home-screen name and icon; per-device settings cannot change those OS launcher assets.

## Data and security limits

Patient, appointment, bed, invoice, and preference data are stored in Supabase and scoped by hospital membership using row-level security; a local browser cache is used by the current UI. Browser caches, downloaded backups, and invoice PDFs may contain sensitive information and must be handled securely. Supabase authentication and row-level security are not by themselves a compliance certification, clinical safety review, or substitute for backups and operational security controls. Do not use real patient information until the deployment, access model, retention, backups, and applicable privacy requirements have been independently reviewed.

Use **Settings → Start a new HMS → Clear all hospital data** to remove records and preferences from the current hospital workspace after confirmation. This affects every device in that workspace and does not delete downloaded backups.

The frontend applies a Content Security Policy and validates records before use. Its `connect-src` allows only this project's Supabase URL; update that host in `index.html` if you change Supabase projects. Hospital membership and data access are enforced by Supabase row-level security; browser-side validation is not a security boundary.
