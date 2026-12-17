-- MARC Phase 3C: authenticated owner management via audited RPC.
-- No admin table grants are added. The public entrypoint runs as caller;
-- the privileged implementation is confined to a non-exposed schema.
create schema marc_private;
revoke all on schema marc_private from public, anon, authenticated;
grant usage on schema marc_private to authenticated;

alter table public.audit_events add column details jsonb not null default '{}'::jsonb;

create function marc_private.owner_action(p_action text, p_input jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  claims jsonb := auth.jwt();
  target uuid;
  course_ref uuid;
  student_ref uuid;
  expiry timestamptz;
  enabled boolean;
  label text;
  course_description text;
  ordinal integer;
  result jsonb;
begin
  -- Check current owner membership, active and verified identity, live session,
  -- and the TOTP factor bound to that session. Fail closed at every boundary.
  if actor is null or claims->>'role' is distinct from 'authenticated'
    or coalesce(claims->>'is_anonymous','false') <> 'false'
    or claims->>'aal' is distinct from 'aal2'
    or coalesce(claims->>'session_id','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  then raise exception 'Owner authentication required' using errcode='42501'; end if;

  if not exists (
    select 1 from public.owners o join public.profiles p on p.id=o.user_id
    join auth.users u on u.id=o.user_id
    join auth.sessions s on s.user_id=u.id
    join auth.mfa_factors f on f.id=s.factor_id and f.user_id=u.id
    where o.user_id=actor and p.active and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until<=now())
      and s.id=(claims->>'session_id')::uuid and s.aal::text='aal2'
      and (s.not_after is null or s.not_after>now())
      and f.factor_type::text='totp' and f.status::text='verified'
      and exists(select 1 from auth.mfa_amr_claims am
        where am.session_id=s.id and am.authentication_method='totp')
  ) then raise exception 'Current owner TOTP session required' using errcode='42501'; end if;

  if p_input is null or jsonb_typeof(p_input) <> 'object' then
    raise exception 'Invalid input' using errcode='22023';
  end if;

  if p_action='list' then
    -- The dedicated MARC project only contains its course users. The owner sees
    -- invitation acceptance/approval state but no auth credentials or tokens.
    select jsonb_build_object(
      'students',coalesce((select jsonb_agg(to_jsonb(t)) from (
        select u.id, u.email, coalesce(p.display_name,'') display_name,
          coalesce(p.active,false) active, (u.email_confirmed_at is not null) confirmed,
          p.id is not null provisioned
        from auth.users u left join public.profiles p on p.id=u.id
        where u.id<>actor and not coalesce(u.is_anonymous,false) order by u.created_at desc, u.id limit 500
      ) t),'[]'::jsonb),
      'courses',coalesce((select jsonb_agg(to_jsonb(t)) from (
        select id,title,description,published from public.courses order by title,id limit 500
      ) t),'[]'::jsonb),
      'lessons',coalesce((select jsonb_agg(to_jsonb(t)) from (
        select id,course_id,title,position,published from public.lessons order by course_id,position limit 5000
      ) t),'[]'::jsonb),
      'enrollments',coalesce((select jsonb_agg(to_jsonb(t)) from (
        select user_id,course_id,granted_at,expires_at,revoked_at from public.enrollments order by user_id,course_id limit 5000
      ) t),'[]'::jsonb),
      'audit',coalesce((select jsonb_agg(to_jsonb(t)) from (
        select id,action,target_id,created_at,details from public.audit_events order by created_at desc,id limit 100
      ) t),'[]'::jsonb),
      'limited', (select count(*)>500 from auth.users where id<>actor and not coalesce(is_anonymous,false))
        or (select count(*)>500 from public.courses)
        or (select count(*)>5000 from public.lessons) or (select count(*)>5000 from public.enrollments)
    ) into result;
    return result;
  elsif p_action='set_student' then
    student_ref := (p_input->>'user_id')::uuid;
    label := trim(coalesce(p_input->>'display_name',''));
    if student_ref is null or student_ref=actor or length(label)>120
      or jsonb_typeof(p_input->'active') is distinct from 'boolean'
    then raise exception 'Invalid student' using errcode='22023'; end if;
    enabled := (p_input->>'active')::boolean;
    if not exists(select 1 from auth.users u where u.id=student_ref
      and not coalesce(u.is_anonymous,false)
      and (not enabled or (u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now()))))
    then raise exception 'Student missing or email not confirmed' using errcode='22023'; end if;
    insert into public.profiles(id,display_name,active) values(student_ref,label,enabled)
      on conflict(id) do update set display_name=excluded.display_name,active=excluded.active;
    target := student_ref;
    result := jsonb_build_object('id',target,'active',enabled);
  elsif p_action='save_course' then
    label := trim(coalesce(p_input->>'title',''));
    course_description := coalesce(p_input->>'description','');
    if length(label) not between 1 and 160 or length(course_description)>4000
      or jsonb_typeof(p_input->'published') is distinct from 'boolean'
    then raise exception 'Invalid course' using errcode='22023'; end if;
    enabled := (p_input->>'published')::boolean;
    target := nullif(p_input->>'id','')::uuid;
    if target is null then
      insert into public.courses(title,description,published) values(label,course_description,enabled) returning id into target;
    else
      update public.courses set title=label,description=course_description,published=enabled where id=target;
      if not found then raise exception 'Course not found' using errcode='22023'; end if;
    end if;
    result := jsonb_build_object('id',target,'published',enabled);
  elsif p_action='save_lesson' then
    course_ref := (p_input->>'course_id')::uuid;
    label := trim(coalesce(p_input->>'title',''));
    ordinal := (p_input->>'position')::integer;
    if course_ref is null or length(label) not between 1 and 160 or ordinal is null
      or ordinal not between 0 and 10000 or jsonb_typeof(p_input->'published') is distinct from 'boolean'
    then raise exception 'Invalid lesson' using errcode='22023'; end if;
    enabled := (p_input->>'published')::boolean;
    target := nullif(p_input->>'id','')::uuid;
    if target is null then
      insert into public.lessons(course_id,title,position,published) values(course_ref,label,ordinal,enabled) returning id into target;
    else
      update public.lessons set title=label,position=ordinal,published=enabled where id=target and course_id=course_ref;
      if not found then raise exception 'Lesson not found' using errcode='22023'; end if;
    end if;
    result := jsonb_build_object('id',target,'course_id',course_ref,'published',enabled);
  elsif p_action='grant_access' then
    student_ref := (p_input->>'user_id')::uuid;
    course_ref := (p_input->>'course_id')::uuid;
    expiry := nullif(p_input->>'expires_at','')::timestamptz;
    if student_ref is null or student_ref=actor or course_ref is null
      or (expiry is not null and expiry<=now())
      or not exists(select 1 from public.profiles p join auth.users u on u.id=p.id
        where p.id=student_ref and p.active and u.email_confirmed_at is not null
        and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<=now()))
      or not exists(select 1 from public.courses where id=course_ref)
    then raise exception 'Invalid enrollment' using errcode='22023'; end if;
    insert into public.enrollments(user_id,course_id,granted_at,expires_at,revoked_at)
      values(student_ref,course_ref,now(),expiry,null)
      on conflict(user_id,course_id) do update set granted_at=excluded.granted_at,expires_at=excluded.expires_at,revoked_at=null;
    target := student_ref;
    result := jsonb_build_object('user_id',student_ref,'course_id',course_ref,'expires_at',expiry);
  elsif p_action='revoke_access' then
    student_ref := (p_input->>'user_id')::uuid;
    course_ref := (p_input->>'course_id')::uuid;
    update public.enrollments set revoked_at=now()
      where user_id=student_ref and course_id=course_ref and revoked_at is null;
    if not found then raise exception 'Active enrollment not found' using errcode='22023'; end if;
    target := student_ref;
    result := jsonb_build_object('user_id',student_ref,'course_id',course_ref,'revoked',true);
  else
    raise exception 'Unknown owner action' using errcode='22023';
  end if;

  -- Database mutation and its audit record share the same transaction.
  insert into public.audit_events(actor_id,action,target_id,details) values(actor,p_action,target,result);
  return result;
end
$$;
revoke all on function marc_private.owner_action(text,jsonb) from public, anon, authenticated;
grant execute on function marc_private.owner_action(text,jsonb) to authenticated;

create function public.marc_owner_action(p_action text, p_input jsonb default '{}'::jsonb)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select marc_private.owner_action(p_action,p_input); $$;
revoke all on function public.marc_owner_action(text,jsonb) from public, anon, authenticated;
grant execute on function public.marc_owner_action(text,jsonb) to authenticated;
