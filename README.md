# AWS Student Builder Group at RIT — Recruitment Site

Student-led recruitment page and permanent `/apply` redirect router for the AWS Student Builder Group at Rajarambapu Institute of Technology (RIT).

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Single Configuration (`src/config/siteConfig.ts`)

All public status and link fields live in `src/config/siteConfig.ts`:

- `registrationStatus`: `'coming_soon' | 'open' | 'closed'`
- `formResponderUrl`: HTTPS Google Forms responder URL (`https://docs.google.com/forms/d/e/.../viewform` or `https://forms.gle/...`)
- `deadlineIst`: Optional IST deadline string (`null` until confirmed)
- `verifiedContact`: Optional verified organizer contact (`null` until confirmed)
- `canonicalSiteUrl`: Confirmed stable production landing URL (`null` until deployed)

`/apply` validates the responder URL via `src/lib/applyRedirect.ts` and blocks `/edit` links or non-Google-Forms hosts. In production it returns HTTP `302` with `Cache-Control: no-store`.

## Google Form Setup

See `tools/FORMS_SETUP.md` for creating the unpublished draft via `tools/create-recruitment-form.gs` and applying `tools/form-header-banner.png` (`1600 × 400`).

## Permanent URL & Git Deployment

Point your printed campus poster QR strictly at your stable production landing URL (`/`), never directly at Google Forms or a temporary preview URL. Updates pushed to `main` update `/apply` and page content without changing the printed QR.

### Option A: GitHub -> Vercel (fixed `.vercel.app` or custom domain)

1. Push this repository to GitHub (`main` branch).
2. Import the repository in Vercel (`vite` preset, build command `npm run build`, output directory `dist`).
3. `vercel.json` routes `/apply` to `api/apply.ts` for server-side `302` (`Cache-Control: no-store`) redirects.
4. Once `https://<your-project>.vercel.app` is live and verified, set `canonicalSiteUrl` in `src/config/siteConfig.ts`.

### Option B: Git -> Cloudflare Workers

1. Connect the repository's `main` branch in Cloudflare Workers & Pages using `wrangler.jsonc` (`npm run build` -> `dist/`, Worker entry `worker/index.ts`).
2. `worker/index.ts` serves `dist/` assets and handles `/apply` with `302` (`Cache-Control: no-store`).

## Launch & Print-Ready Checklist

- **Ready for review**: Landing page built cleanly, `/apply` states verified, Google Form draft created privately.
- **Ready to print** (only after organizer approves publication and sets live `formResponderUrl` + `canonicalSiteUrl`):
  1. Open the production landing URL on a signed-out phone.
  2. Tap **Register** (`/apply`), confirm it opens the live Google Form, and submit one labeled test entry.
  3. Push a small production update to `main` and verify the exact same QR URL still opens the updated site.
