# Cloudflare Pages preview and handover

Connect only the private M.A.R.C repository to a Pages project named marc-learning-portal. Production branch main; React (Vite); build npm run build; output dist; repository root; NODE_VERSION=22. No secrets or real course content in the preview. The public preview is not a secure student portal. Disable automatic production deployments until reviewed if desired. GitHub Pages remains inactive.

## Handover
Prefer client-owned Cloudflare and backend accounts for production. Transfer the private GitHub repository to the client, reconnect the repository in a client-owned Pages project, configure environment variables securely, verify deployment and domain, then remove obsolete access and preview projects after acceptance. Never transfer personal account credentials. No paid services without approval.

## Acceptance
Verify build logs, preview URL, mobile and desktop navigation, and absence of real student data. Dependency lockfile must be committed before production. Authentication, authorization and protected media remain launch blockers.
