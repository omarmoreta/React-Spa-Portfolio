# React SPA Portfolio

A portfolio made with React and bootstrap to catalog projects, about, and email functionality
.
Deployed on Vercel: https://omoreta-portfolio.vercel.app/

## Contact form

The contact form posts to a Vercel serverless function ([api/contact.mjs](api/contact.mjs)) that sends mail through [Resend](https://resend.com). Set these environment variables in Vercel (and in a local `.env`/`.env.local` for development):

- `RESEND_API_KEY`: Resend API key (server-side only, never exposed to the browser)
- `CONTACT_TO_EMAIL`: inbox that receives messages
- `CONTACT_FROM_EMAIL` (optional): verified sender, e.g. `Portfolio <contact@yourdomain.com>`; defaults to Resend's `onboarding@resend.dev`, which can only deliver to your own Resend account email

The function validates input, escapes HTML, strips header-injection characters, silently drops submissions that fill the hidden honeypot field, and rate limits per IP (best effort). `npm start` also serves `/api/contact` through a dev-only Vite plugin ([scripts/dev-api.mjs](scripts/dev-api.mjs)), reading the variables above from `.env` or `.env.local`, so you can try the form locally without `vercel dev`.

## Scripts

Install dependencies with `npm install`. In the project directory, you can run:


### `npm start`

Runs the Vite development server.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The development server reloads the page when you make changes.

### `npm test`

Launches the Vitest runner in the interactive watch mode.

### `npm run test:coverage`

Runs the unit tests once and prints a coverage report (also written to `coverage/`).

### `npm run test:a11y`

Runs axe-core (via `@axe-core/playwright`) against the page on desktop and mobile viewports with every rule set enabled: WCAG 2.0/2.1/2.2 A, AA and AAA, best practices and experimental rules. Any violation fails the run. Use `BASE_URL=https://... npm run test:a11y` to audit a deployed site.

### `npm run lighthouse`

Builds the app, serves it with `vite preview`, and runs Lighthouse (mobile and desktop). Fails unless every category scores 100 (override with `MIN_SCORE=90`). Pass a URL to audit a deployed site: `node scripts/lighthouse.mjs https://omoreta-portfolio.vercel.app/`. Reports are written to `lighthouse-reports/`. Requires Chrome.

### `npm run test:e2e` / `npm run test:e2e:prod`

Runs the same Playwright browser tests against the local app (starting
`npm start` if needed) or against production. Use `BASE_URL=<url> npx playwright test`
for any other target. Run `npx playwright install chromium` once beforehand.

### `npm run build`

Builds the production site into the `dist` directory.