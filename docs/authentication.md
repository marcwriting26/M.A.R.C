# MARC authentication and database contract

## Phase 3B — deployed and verified (2026-12-17)

Target: dedicated MARC project `jcldtlprgjxwmggesmmg` (marcwriting's Project), Supabase Free plan. No other projects or paid services were changed. GitHub remains the source of truth for SQL.

Applied migrations (the version prefixes match remote migration history):
- `supabase/migrations/20261217213605_marc_core_security.sql`
- `supabase/migrations/20261217213724_marc_optimize_rls_jwt.sql`

The earlier SQL under `supabase/drafts/` is historical planning only; do not execute it on top of the deployed migrations. Seven tables are protected by RLS with eight policies. Anonymous access and unapproved enrollment are denied by the database, even if a user bypasses the browser. New profiles are inactive by default; only trusted backend operations can provision accounts and assign valid course enrollments. Courses and lessons default to draft, and current active enrollments are checked on each request. Expiry, revocation, future grant times, and inactive profiles block course/lesson/progress access. Only own accessible progress can be inserted or updated; its identifiers cannot be updated. Owner membership is server-managed and singleton-constrained. No direct client admin writes, including at aal2, are allowed. Audit events are server-only, with service-role insert/read permissions and no direct service-role update/delete. The trusted backend must perform privileged mutations and append audit events in the same transaction. Service credentials must remain server-side.

### Authentication dashboard (confirmed)

- Public user signup: disabled (changed from enabled).
- Anonymous sign-ins: disabled.
- Manual identity linking: disabled.
- Email confirmation: enabled; email provider enabled.
- App authenticator TOTP: enabled; AAL1 session-duration limit enabled.
- SMS MFA remains disabled (paid feature; do not upgrade).
- Site URL: `https://marc-learning-portal.wisdomokobah.workers.dev` (development preview; changed from localhost).
- Additional redirect allowlist: empty. Add only exact implemented callback URL(s) during the auth integration phase; never use production wildcards. Update Site URL on client handover/custom domain.

These project-level settings are managed separately from migrations and must be checked after a project transfer or restore. TOTP availability does not itself enforce owner MFA; the future server must verify current active owner membership, a valid live session, and a verified TOTP/aal2 factor for every privileged operation. Disabling public signup is not a replacement for course entitlement checks. No real users, invites or owner bootstrapping were performed.

### Database validation

Run `supabase/tests/phase3b_security.sql` only against the empty MARC development project or an isolated test database with the migrations applied. It uses synthetic IDs and emails, transaction-scoped role/claim simulation, and rolls all fixtures back. Do not run on a populated client database (tests expect exact total counts).

57 assertions passed twice on the connected MARC database, including after the second migration. Verified all seven tables have RLS enabled and eight policies. Confirmed zero persistent auth users and zero application rows after first test run; the repeated suite also completed its rollback. Supabase's security, performance, and health checks completed with zero warning/critical findings after optimization. The informational RLS-enabled-without-policy finding for audit_events is intentional (client access must remain denied). SQL role/claim simulation is not an end-to-end auth session or invitation delivery test.

### Remaining acceptance gates (do not onboard real users or upload paid content)

1. Implement frontend session handling, exact invitation callback and recovery flows; verify actual email invitations, disabled public/anonymous signup, signup/invitation replay, login/logout and password recovery end to end.
2. Bootstrap exactly one verified owner, enroll and verify TOTP, and test aal1/aal2 and invalidated-session enforcement using actual sessions. Build a trusted, audited server API for approval, invitations, grant/revoke/expire and content publication; do not expose a service-role key.
3. Secure recording storage and authorized playback; never store media URLs or secrets in publicly readable tables. No provider can guarantee absolute prevention of screen capture or copying. Do not activate paid media services without explicit approval.
4. Verify the integrated Cloudflare development deployment, handover settings and real role flows before client launch. The currently deployed frontend remains a fictional, disconnected preview.

External references: https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/auth/auth-mfa ; https://supabase.com/docs/guides/auth/concepts/redirect-urls .
