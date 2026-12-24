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

The site can be installed from a supported browser on desktop and mobile. On iPhone or iPad, use Safari's Share menu and choose **Add to Home Screen**. Each installation keeps using that browser/device's local data; installing does not create an account or synchronize records. The service worker checks for new app files when the app is opened or focused; new files are used on the next launch or reload, and local storage is preserved during updates.

Set a hospital name and PNG, JPEG, or WebP logo in Settings, then select **Save branding** to apply them to the app UI, browser tab, and newly generated invoice PDFs. The shared static PWA manifest controls the installed home-screen name and icon; per-device settings cannot change those OS launcher assets.

## Data and security limits

Patient, appointment, bed, invoice, and preference data are stored in browser local storage on the current device. They are not encrypted, password-protected, backed up automatically, or synchronized. Anyone with access to this browser profile can access this data. Do not use this static demo for real patient information or as a substitute for a compliant clinical system. Downloaded backups and invoice PDFs may contain sensitive information and must be handled securely.

Use **Settings → Start a new HMS → Clear all local data** to remove this app's records and preferences from the current browser after confirmation. This does not clear other devices or downloaded backups.

The static site applies a Content Security Policy and the UI validates records before use, but browser-side controls cannot provide server-side access control, audit logging, or protection against a compromised device or browser extension.
