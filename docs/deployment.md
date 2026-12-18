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
