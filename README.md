# Fixly HMS

Fixly Hospital Management System is a React application built with Vite.

## Run locally

```sh
pnpm install
pnpm dev
```

## Production build

```sh
pnpm build
pnpm preview
```

## GitHub Pages

The app is published at <https://shivv92.github.io/Fixly-hms/>. Routes use URL hashes so pages such as Doctors also work when opened directly.

Every push to `main` builds the app and deploys it to GitHub Pages through GitHub Actions.

## Data and security limits

Patient, appointment, bed, invoice, and preference data are stored in browser local storage on the current device. They are not encrypted, password-protected, backed up automatically, or synchronized. Anyone with access to this browser profile can access this data. Do not use this static demo for real patient information or as a substitute for a compliant clinical system. Downloaded backups and invoice PDFs may contain sensitive information and must be handled securely.

The static site applies a Content Security Policy and the UI validates records before use, but browser-side controls cannot provide server-side access control, audit logging, or protection against a compromised device or browser extension.
