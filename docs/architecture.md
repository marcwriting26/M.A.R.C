# Architecture and release gates

MARC is an invitation-only learning portal. Existing sales page, Paystack, Selar and Zoom remain independent. Owner verifies payment manually and grants course-specific enrollment with optional expiry. Books may be downloaded; recordings require protected streaming.

## Boundaries
Frontend: React, TypeScript, Vite, Tailwind. Planned backend: managed authentication, relational database and server-side authorization. No backend is configured in phase 1. Owner and student interfaces must never be treated as authorization boundaries.

## Security requirements
- Deny access by default; validate active enrollment, publication and expiry on every protected request.
- Owner MFA required for privileged operations. Invitations single-use and expiring. No public registration.
- Private storage; short-lived playback credentials issued server-side. Never expose provider secrets or raw recording URLs.
- DRM and individualized watermarking reduce copying but cannot guarantee prevention. Two devices and one playback session are provisional limits.
- Audit access grants, revocations and content changes. Revoke playback credentials within a documented bounded interval.
- Test cross-student access, expired enrollment, revoked access, privilege escalation and direct media requests before launch.

## Release gates
1. Foundation: source scaffold, build and lockfile verification.
2. Design: accessible responsive screens, client branding approval.
3. Backend: verified authorization tests and owner bootstrap.
4. Learning and management: functional end-to-end workflows.
5. Media: provider selection, cost approval and playback tests.
6. Production: security review, backup/restore and client acceptance.

Open questions: recording volume, expected concurrency, branding, video budget, retention policy and access duration. No paid services or production deployment authorized.
