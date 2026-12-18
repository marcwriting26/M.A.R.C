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

## Phase 3C — recovery and integration verification (2026-12-18)

The applied migration `20261217214610_marc_owner_management.sql` introduces an
explicit owner RPC. The public entrypoint is SECURITY INVOKER; its privileged
implementation is scoped to the non-exposed `marc_private` schema. Every call
checks the authenticated, verified-email, active singleton owner, live session
identity and expiry, AAL2, and that session's verified TOTP factor and TOTP
authentication record. Direct browser administrative table writes remain
denied. The RPC is the only new administrative path; all successful mutations
and audit details share one transaction. Supported operations: list records,
approve/deactivate verified students, create/edit/publish courses and lessons,
grant/renew/revoke course access, and list recent audit events.

The frontend uses the official pinned Supabase JS client with the project's
publishable (not service/secret) key. It verifies the user before showing account
features. It supports password login, invitation and recovery callback handling,
password setup (12 character minimum in the UI), TOTP enrollment/challenge,
approval waiting, student course/lesson/progress views and an owner dashboard.
The callback is consumed once and the pending action is bound to a session ID
in tab-local storage for reload continuity. Unauthenticated fictional demo
views are explicitly separated; they never query owner/student course data.
The student and owner screens revalidate data on focus and periodically.
Cloudflare static security headers are defined in `public/_headers`; confirm
their live delivery during staging verification.

### Evidence and remaining launch gates

- Phase 3B database regression: 57/57 passed on the connected empty MARC project.
- Phase 3C owner RPC regression: 30/30 passed on the same project.
- Supabase warning/critical security, performance, health checks: none reported.
- Production TypeScript/Vite build: passed.
- Browser integration with mocked Supabase network: 13/13 passed (including
  login, approval, student revocation, MFA gate/challenge, owner server denial,
  invitation setup/reload, invalid links, recovery request and mobile layout).
- Production npm dependency audit: zero reported vulnerabilities at verification.

The SQL fixtures simulate database roles/claims and TOTP session records;
the browser fixtures intercept network calls. Neither proves Supabase's real
email invitation delivery, redirect/replay behavior, or real TOTP session
binding to internal Auth tables. Before production, test with an explicitly
authorized test mailbox and genuine sessions, including expired/replayed links,
lost/revoked MFA, sign-out/session deletion, and owner registration. Bootstrap
the single verified owner only after the mailbox/account is agreed. No real
accounts were created during this verification.

Invitation sending remains gated: only the authorized Supabase dashboard may
create test invitations for controlled mailboxes until an audited server
invitation endpoint and reliable email delivery are tested. The portal has no
public signup and exposes no administrative credential. No payment or recording
service has been enabled. Do not merge the Phase 3C development branch into
the live preview branch until the staging acceptance decision.

## Client deployment authentication configuration (2026-12-18)

Verified in the dedicated MARC Supabase dashboard on the client's Free plan:
- Site URL: `https://marc-learning-portal.marcwriting26.workers.dev`.
- Redirect allowlist: exactly the same URL, no wildcard or old preview URL.
- Public signup and anonymous sign-ins remain disabled; email authentication and confirmation remain enabled.
- Custom SMTP remains disabled. The default Supabase SMTP provider only sends to project team addresses and is limited to two emails per hour. The authorized test student mailbox is not a team member. Do not elevate students to project team members to bypass this restriction.
- Read-only database check confirmed zero auth users and zero test users. No invitation was sent and no permissions, paid services, or other projects were changed.

Next: configure a client-owned free transactional SMTP provider with a verified sender, test delivery to the authorized student mailbox and complete genuine session and MFA acceptance tests. No production onboarding or paid content upload until the remaining gates pass. See https://supabase.com/docs/guides/auth/auth-smtp and https://supabase.com/docs/guides/auth/rate-limits.

## Live student authentication acceptance (2026-12-18)

The client's Brevo account is on the Free plan with 300 daily emails and a verified sender. SMTP key creation requires phone verification; the user chose to defer it. Unsaved Supabase SMTP fields were canceled and custom SMTP remains disabled. No SMTP key or paid service was created. No external invitation or password-recovery email was sent.

With explicit authorization, one controlled test student was created through the Supabase Auth dashboard using manual email confirmation (test-only, not a substitute for verifying production recipients). Genuine login on the client Workers deployment succeeded; the app displayed the approval gate both immediately and after reload. A read-only database query confirmed one signed-in, confirmed test account and one genuine session. The test account was never a project team member or owner.

Live entitlement QA: temporary synthetic records were created by scoped privileged SQL in the otherwise-empty test database, NOT through the owner UI. Published fictional courses and a draft lesson contained no paid content. Verified using the same genuine student session:
- Unapproved profile: blocked; approved profile with no enrollment: no available courses.
- Grant one time-limited test enrollment: only that course appears; the other published but unenrolled course is not visible.
- Only the published lesson appears; the draft lesson is not visible. Mark-as-complete succeeded, independently verified as one completed progress record in the database.
- Revoking the enrollment during an open lesson and pressing Refresh access removed the course and returned the student to an empty course list.
- Sign out and reload returned to the invitation-only login page; database confirmed zero test sessions.

Cleanup: removed only the temporary QA course, lesson, enrollment, profile and progress fixtures after the successful revocation test. Verified one remaining test Auth user, zero sessions, profiles, owners, courses, lessons, enrollments and progress records. The test login remains unapproved. No real course content, payments, client owner or other project was modified.

Remaining gates: real owner bootstrap and TOTP/AAL2 session binding; owner dashboard live approval/management actions; email delivery and invitation/recovery/replay testing after SMTP setup; protected media delivery; production review. The live student QA does not prove owner authorization or video-download prevention. Keep Phase 3C as staging until those gates pass.

## Verified client owner bootstrap (2026-12-18)

The user explicitly authorized the client's MARC mailbox as the sole owner. The Supabase dashboard sent a real invitation to that existing organization-team address using the built-in SMTP service. The recipient accepted it and set a password: the database independently confirmed email verification, password presence, and a genuine invitation session. This demonstrates invitation delivery to the permitted team mailbox only, not delivery to outside students.

A guarded transactional bootstrap created one active owner profile, one singleton owner membership and one bootstrap audit event. Verified exactly one owner with confirmed email and an active profile. The student remains unapproved. No project team membership, paid service or other project was changed. No MFA factor was verified at bootstrap, so the owner management RPC must still refuse all privileged operations until a live AAL2 TOTP session exists.

A subsequent password sign-in attempt from the cloud browser returned a generic credential-related sign-in error and created no new owner session; the original invitation session remains. No claim of live MFA or owner management acceptance yet. Next: retry with the password established by the recipient, enroll a client-controlled TOTP authenticator and complete genuine AAL2 verification, management actions and audit checks.
