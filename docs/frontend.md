# MARC frontend implementation

The responsive frontend now applies the approved MARC Figma design to the existing authenticated portal. Reference: https://www.figma.com/design/PKxd4c4bmaXMZFQcuYr1K5 (login 9:31, student 3:27 / 3:90, owner 3:278).

## Implemented

- Green, cream and white design tokens; self-hosted DM Sans and Lora typography.
- Lucide icons matching the Iconify/Lucide set used in Figma. Labels remain visible; decorative icons are hidden from assistive technology.
- Sign-in, recovery, invitation password setup, owner MFA and account-access states.
- Shared desktop sidebar and mobile bottom navigation, keyboard focus treatment and skip link.
- Student courses, completion progress, lesson list, account information and truthful recording/empty states.
- Owner overview with actual counts, student review/search, course and lesson forms, enrollment management and audit records.
- Clearly labelled fictional preview, isolated from Supabase.

The UI only shows functionality backed by existing data. The Figma examples of payments, live-session scheduling, downloadable resources and video playback are not connected features. No sample students or payment statuses are inserted into production.

## Security and deployment boundary

Authentication callbacks, invitation/recovery handling, MFA verification, Supabase queries, protected owner RPC actions, refresh/revocation handling and production headers retain their existing implementation. This phase adds no database migration and makes no production database or hosting changes. Client-side UI visibility is not an authorization boundary; the existing server checks remain required.

Fonts and icons are bundled locally; no runtime font or icon service is required. Font packages carry SIL Open Font License notices; Lucide carries its package license. No paid service was activated.

## Verification

Run `npm ci`, `npm run build`, `npx playwright install --with-deps chromium --only-shell`, then `npx playwright test`. For an existing Chromium executable, set `MARC_CHROMIUM_PATH`.

The browser suite uses intercepted synthetic Supabase responses, never real accounts. Coverage includes sign-in failures, pending access, grant visibility, lesson progress, revocation refresh, owner MFA gating, server rejection, invitation replay/reload, invalid links, recovery privacy, student review, mobile layouts at 320/390/768px, bundled typography/icons and the production content-security policy. Screenshots are generated under ignored `test-results/` for visual review.

This is frontend verification, not a new live database security audit or end-to-end email-delivery test. Protected video delivery, payments, session scheduling and resource delivery remain separate implementation work. The owner must still complete authenticator enrollment before managing live records.
