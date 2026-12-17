-- MARC Phase 3B: initial database security foundation.
-- Public data API users cannot provision accounts, enrollments, courses, or owners.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  active boolean not null default false
);
create table public.owners (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  singleton boolean not null default true unique check (singleton)
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  published boolean not null default false
);
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  position integer not null check (position >= 0),
  published boolean not null default false,
  unique (course_id, position)
);
create table public.enrollments (
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  primary key (user_id, course_id),
  check (expires_at is null or expires_at > granted_at)
);
create table public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed boolean not null default false,
  primary key (user_id, lesson_id)
);
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_id uuid,
  created_at timestamptz not null default now()
);
create index enrollments_course_id_idx on public.enrollments(course_id);
create index lesson_progress_lesson_id_idx on public.lesson_progress(lesson_id);
create index audit_events_actor_id_idx on public.audit_events(actor_id);

alter table public.profiles enable row level security;
alter table public.owners enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.audit_events enable row level security;

revoke all on public.profiles, public.owners, public.courses, public.lessons,
  public.enrollments, public.lesson_progress, public.audit_events from public, anon, authenticated;
grant select on public.profiles, public.owners, public.courses, public.lessons,
  public.enrollments, public.lesson_progress to authenticated;
grant insert (user_id, lesson_id, completed), update (completed)
  on public.lesson_progress to authenticated;
-- A service-role credential is trusted backend only; never ship it to the browser.
grant select, insert, update, delete on public.profiles, public.owners, public.courses,
  public.lessons, public.enrollments, public.lesson_progress to service_role;
grant select, insert on public.audit_events to service_role;
revoke update, delete, truncate, references, trigger on public.audit_events from service_role;

-- Status and own membership are readable before MFA; neither grants admin privileges.
create policy own_profile on public.profiles for select to authenticated
  using (id = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false');
create policy own_owner_membership on public.owners for select to authenticated
  using (user_id = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false');
create policy own_enrollment on public.enrollments for select to authenticated
  using (user_id = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false');

-- Evaluates the enrollment and profile on every database request.
create policy enrolled_courses on public.courses for select to authenticated
  using (published and exists (
    select 1 from public.enrollments as e
    join public.profiles as p on p.id = e.user_id
    where e.course_id = courses.id and e.user_id = (select auth.uid())
      and p.active and e.revoked_at is null and e.granted_at <= now()
      and (e.expires_at is null or e.expires_at > now())
  ));
-- The nested course query itself runs under RLS. No bypass/definer function.
create policy enrolled_lessons on public.lessons for select to authenticated
  using (published and exists (
    select 1 from public.courses as c where c.id = lessons.course_id and c.published
  ));
-- Only own progress for lessons the student can currently read; IDs immutable.
create policy own_progress on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.lessons as l where l.id = lesson_progress.lesson_id
  ));
create policy insert_progress on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.lessons as l where l.id = lesson_progress.lesson_id
  ));
create policy update_progress on public.lesson_progress for update to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.lessons as l where l.id = lesson_progress.lesson_id
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.lessons as l where l.id = lesson_progress.lesson_id
  ));

-- No client-side administrative or audit policies. An aal2 JWT does not grant
-- administrative access by itself. The future server API must require current
-- active owner membership, verified TOTP/aal2 and live session before each
-- privileged mutation, and insert an audit event in that same transaction.
-- Recording storage/delivery and authentication-provider settings are separate.
