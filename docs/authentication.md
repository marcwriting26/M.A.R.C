# Authentication and database contract

Draft SQL in supabase/drafts is not a deployed migration. Create a dedicated MARC development project, never reuse another client's database. Generate migration with CLI after local verification. Disable public and anonymous signup; require verified email; invite through trusted server only. Bootstrap owner explicitly using verified auth user ID. Owner membership is server-managed; require verified TOTP and aal2 for all future privileged operations, with live membership and session checks. No owner writes are granted by the draft. Student access requires active profile, published course and lesson, current unrevoked enrollment. Progress is self-only. No media URLs or secrets in public tables. Service credentials stay server-side. Audit events must be written by trusted server in the same transaction as privileged mutations. Browser preview remains fictional and disconnected.

## Acceptance tests
Anonymous reads denied; unrelated student cannot read courses or progress; draft course/lesson hidden; expired, future and revoked enrollment denied; inactive profile denied; progress insert/update cannot target another student or inaccessible lesson; owner at aal1 cannot administer; owner at aal2 can only use audited operations once implemented; public signup disabled; invitation replay rejected. Run database advisors and tests on isolated project before deployment. No real users until all gates pass.

References: https://supabase.com/docs/guides/database/postgres/row-level-security and https://supabase.com/docs/guides/auth/auth-mfa.
