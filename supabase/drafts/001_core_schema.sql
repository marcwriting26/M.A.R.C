begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '',
 active boolean not null default true
);
create table public.owners (
 user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.courses (
 id uuid primary key default gen_random_uuid(),
 title text not null, description text not null default '', published boolean not null default false
);
create table public.lessons (
 id uuid primary key default gen_random_uuid(),
 course_id uuid not null references public.courses(id) on delete cascade,
 title text not null, position integer not null check(position >= 0),
 published boolean not null default false, unique(course_id,position)
);
create table public.enrollments (
 user_id uuid not null references public.profiles(id) on delete cascade,
 course_id uuid not null references public.courses(id) on delete cascade,
 granted_at timestamptz not null default now(), expires_at timestamptz,
 revoked_at timestamptz, primary key(user_id,course_id),
 check(expires_at is null or expires_at > granted_at)
);
create table public.lesson_progress (
 user_id uuid not null references public.profiles(id) on delete cascade,
 lesson_id uuid not null references public.lessons(id) on delete cascade,
 completed boolean not null default false, primary key(user_id,lesson_id)
);
create table public.audit_events (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id),
 action text not null, target_id uuid, created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.owners enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.audit_events enable row level security;
revoke all on public.profiles,public.owners,public.courses,public.lessons,public.enrollments,public.lesson_progress,public.audit_events from public,anon,authenticated;
grant select on public.profiles,public.owners,public.courses,public.lessons,public.enrollments,public.lesson_progress,public.audit_events to authenticated;
grant insert,update on public.lesson_progress to authenticated;
create policy own_profile on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy own_owner_membership on public.owners for select to authenticated using (user_id=(select auth.uid()));
create policy own_enrollment on public.enrollments for select to authenticated using (user_id=(select auth.uid()));
create policy enrolled_courses on public.courses for select to authenticated using (published and exists(select 1 from public.enrollments e join public.profiles p on p.id=e.user_id where e.course_id=courses.id and e.user_id=(select auth.uid()) and p.active and e.revoked_at is null and e.granted_at<=now() and (e.expires_at is null or e.expires_at>now())));
create policy enrolled_lessons on public.lessons for select to authenticated using (published and exists(select 1 from public.courses c where c.id=lessons.course_id and c.published));
create policy own_progress on public.lesson_progress for select to authenticated using (user_id=(select auth.uid()) and exists(select 1 from public.lessons l where l.id=lesson_progress.lesson_id));
create policy insert_progress on public.lesson_progress for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from public.lessons l where l.id=lesson_progress.lesson_id));
create policy update_progress on public.lesson_progress for update to authenticated using (user_id=(select auth.uid()) and exists(select 1 from public.lessons l where l.id=lesson_progress.lesson_id)) with check (user_id=(select auth.uid()) and exists(select 1 from public.lessons l where l.id=lesson_progress.lesson_id));
-- Owner administration is deliberately denied until audited server operations exist.
commit;
