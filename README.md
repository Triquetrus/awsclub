# AWS Student Builder Group at RIT — Recruitment Site

Student-led recruitment page for the AWS Student Builder Group at Rajarambapu Institute of Technology (RIT).

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Configuration (`src/config/siteConfig.ts`)

All registration status and link fields live in `src/config/siteConfig.ts`:

- `registrationStatus`: `'open' | 'closed' | 'coming_soon'`
- `formResponderUrl`: HTTPS Google Forms responder URL (`https://forms.gle/xs2fhzgeBJMfphLQ8`)
- `deadlineIst`: Optional IST deadline string (`null` until confirmed)
- `verifiedContact`: Optional verified organizer contact (`null` until confirmed)
- `canonicalSiteUrl`: Confirmed stable production landing URL (`null` until confirmed)

Every **Register** button links directly to the validated Google Forms responder URL (`https://forms.gle/xs2fhzgeBJMfphLQ8`).

## Google Form Setup

See `tools/FORMS_SETUP.md` for creating/updating the form via `tools/create-recruitment-form.gs` and applying `tools/form-header-banner.png` (`1600 × 400`).

## Permanent URL & Vercel Deployment

Point your printed campus poster QR strictly at your stable Vercel homepage URL (`/`), never directly at Google Forms. Pushing updates to `main` redeploys the same Vercel project without changing the printed QR.

1. Push changes to GitHub (`main` branch).
2. Vercel automatically builds `npm run build` and serves `dist/` using `vercel.json`.
