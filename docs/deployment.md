# MARC Cloudflare deployment

## Client-owned development portal

- Private repository: `marcwriting26/M.A.R.C` (ownership transfer verified).
- Cloudflare account: `marcwriting26@gmail.com`, account ID `5d57d33e64fafc392b0581892b7ab72a`.
- Worker: `marc-learning-portal`.
- Development URL: https://marc-learning-portal.marcwriting26.workers.dev/.
- Workers Free plan is the required deployment target. Do not activate paid products or services without approval. GitHub Pages remains inactive.

## Git integration verified on 2026-12-26

The client's Worker is connected to the private repository above. Dashboard settings:

| Setting | Value |
| --- | --- |
| Production branch | `phase3c-authentication` |
| Disable builds | Off |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| Build watch include paths | `*` |

The approved responsive frontend was merged by PR #2 into `phase3c-authentication` at commit `4b9446f144013ac0ae00b59d409c54f9b3b3a2fa`. Its tree matches the tested frontend. `main` still contains the older foundation; PR #1 remains open. Do not switch the production branch to `main` until it contains the reviewed application.

At connection verification, the active deployment was still the historical manual version `5afb8109`. A new Git push is needed to exercise the configured build trigger; this document update provides that push. Confirm the resulting Cloudflare build and active deployment before declaring the new frontend live. A successful GitHub Actions run alone does not establish deployment success.

The old Cloudflare build check under account `1eef0bced60c5a83c90df2711261606a` belongs to a different account. Do not use it to assess the client's deployment and do not modify that account as part of this handover.

## Build and deployment acceptance

Use the committed dependency lockfile and Node 22. GitHub Actions compiles TypeScript/Vite and runs mocked Playwright browser tests. Wrangler serves `dist` with single-page-application fallback. Only compiled public frontend assets and `dist/_headers` are deployed; never upload secrets, SQL files or private course media.

1. Confirm the Cloudflare build uses the intended repository, branch and commit.
2. Confirm the build and `wrangler deploy` both succeed in the client's account.
3. Verify the active version and the client URL's updated sign-in, recovery and fictional preview screens.
4. Verify mobile/desktop navigation and production response headers: CSP restricted to the dedicated MARC Supabase project, frame denial, nosniff, no-referrer, permissions policy and noindex.
5. Do not treat fictional preview or mocked tests as proof of real authentication, email delivery or paid-course protection.

## Authentication and launch boundaries

The recovery destination in source targets the client development URL. Confirm Supabase Auth Site URL and exact redirect allowlist before sending invitation or recovery links. Update these settings and the source redirect when adopting the client's custom domain.

Default SMTP is restricted to authorized organization team addresses. Do not grant database or organization administration merely to enable student email. Real invitation/recovery delivery, genuine student approval and owner MFA still require end-to-end acceptance.

Protected video delivery, payment automation, live-session access and resource delivery remain separate work. Do not consider the platform production-ready until real authentication and protected-content tests pass. No course media, payment activation or real-user data is introduced by the frontend deployment.

## Historical deployment

The client previously received a manual static-assets upload of source commit `2dba99c657b001ba759a53978f611a6763297e4a`, version prefix `5afb8109`. Its sign-in and fictional preview rendered at the client URL; historical response-header checks passed. GitHub Actions run `50252428319` passed the then-current build and browser tests. This historical verification does not establish that the latest frontend has deployed.

Keep personal credentials private. Verify the client deployment and any domain configuration before retiring the old personal preview; do not delete or modify unrelated projects.
