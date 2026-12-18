# Cloudflare Workers static assets preview

Connect only the private M.A.R.C repository. Worker name marc-learning-portal; branch main; build npm run build; deploy npx wrangler deploy; preview npx wrangler versions upload. Wrangler serves dist with SPA fallback. Use Node 22. No real student data or secrets in the preview. Public preview is not an authenticated portal. GitHub Pages remains inactive.

## Handover
Transfer private GitHub repository to client and recreate Worker in client-owned Cloudflare account; reconnect Git, configure domain and secrets securely, verify deployment, then retire old preview. Do not share personal credentials. No paid services without approval.

## Acceptance
Verify build logs, Wrangler deployment, live URL and mobile/desktop navigation. Commit dependency lockfile before production. Authentication, authorization and protected media remain launch blockers.

## Phase 3C staging
The authenticated source and its tests are synchronized on a dedicated
`phase3c-authentication` branch, leaving the live `main` deployment unchanged.
GitHub Actions builds the locked dependencies and runs mocked browser tests.
GitHub Pages deployment has been removed from that workflow. Cloudflare must
build from a reviewed branch and serve the copied `dist/_headers` file; check
response headers when deploying. Confirm the exact registered Supabase Site URL
and redirect allowlist before sending any authentic invitation or reset link.
The current recovery link destination is the configured development origin.
Never run real invitation flows on an unapproved preview subdomain, and update
the exact URL and CSP when transferring to the owner's domain/project.

## Client-owned Cloudflare staging — deployed

- Account: MARC client's dedicated Cloudflare account; Workers Free plan ($0/month). No paid products or services activated.
- Worker: `marc-learning-portal`; public development URL: https://marc-learning-portal.marcwriting26.workers.dev/.
- Deployment version shown in dashboard: `5afb8109` (100% Ready, manually deployed via dashboard).
- Source: `phase3c-authentication` commit `2dba99c657b001ba759a53978f611a6763297e4a`; original `main` preview unchanged. GitHub Actions run `50252428319` passed TypeScript/Vite compilation and all Playwright browser tests. Local repeat browser run could not launch Chromium in the current execution environment, but the remote CI run succeeded with its installed browser.
- Direct upload: compiled `dist/index.html`, hashed CSS/JS assets and `dist/_headers` only; assets directory `/`, single-page-application fallback. No source, secret or SQL files uploaded. Git provider login was not completed, so the client's Worker is not yet connected for continuous deployment; update via a verified build upload until the repository is transferred and Git integration is configured.
- Live URL verified: HTTP 200; invitation-only sign-in, recovery screen, fictional student preview and return to sign-in rendered. The HTTP response included CSP limiting connect-src to the dedicated MARC project, frame denial, nosniff, no-referrer, permissions policy, and noindex/no-follow. These checks do not establish real account authentication.
- Recovery redirect in source now targets the new client URL; tested in the browser regression suite. Update Supabase Auth Site URL and exact redirect allowlist to the client URL before sending any test invitation or recovery message. Default SMTP is restricted to authorized organization team addresses; do not grant administrative/team permissions merely to enable student email. Real email, student approval and owner MFA flows remain gated pending email configuration and genuine session tests.
- No course media, payment, or real-user data was added; old personal Cloudflare deployment remains untouched. Do not consider the platform production-ready until real auth and protected content gates pass.
