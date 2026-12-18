# MARC Learning Portal

Private learning portal for MARC Writing. React, TypeScript, Vite and Supabase.
Cloudflare Workers Static Assets hosts the development preview.

## Development
Use Node.js 22 or later.

- `npm ci`
- `npm run dev`
- `npm run build`
- `npx playwright install chromium --only-shell`
- `npm run test:browser`

Browser tests intercept all Supabase requests and use synthetic fixtures. The SQL
regression suites in `supabase/tests/` use transaction rollback and are intended
only for an empty development/test database.

Phase 3C source includes invitation/password recovery, student access and progress,
owner MFA, and audited course/lesson/student/enrollment management. Actual email
delivery, live Auth session/MFA tests, owner bootstrap, and protected recordings
remain release gates. The fictional preview is separate and does not use real data.
Do not upload real course content or onboard learners until the release gates pass.

See [authentication](docs/authentication.md), [deployment](docs/deployment.md),
and [architecture](docs/architecture.md). Never commit service-role keys,
student data, recordings or authentication credentials. The browser's publishable
Supabase key is intentionally public and restricted by database authorization.
