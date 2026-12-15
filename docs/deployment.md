# Cloudflare Workers static assets preview

Connect only the private M.A.R.C repository. Worker name marc-learning-portal; branch main; build npm run build; deploy npx wrangler deploy; preview npx wrangler versions upload. Wrangler serves dist with SPA fallback. Use Node 22. No real student data or secrets in the preview. Public preview is not an authenticated portal. GitHub Pages remains inactive.

## Handover
Transfer private GitHub repository to client and recreate Worker in client-owned Cloudflare account; reconnect Git, configure domain and secrets securely, verify deployment, then retire old preview. Do not share personal credentials. No paid services without approval.

## Acceptance
Verify build logs, Wrangler deployment, live URL and mobile/desktop navigation. Commit dependency lockfile before production. Authentication, authorization and protected media remain launch blockers.
