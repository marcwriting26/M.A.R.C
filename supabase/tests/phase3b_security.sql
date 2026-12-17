-- Phase 3B real-database regression tests. Run only on MARC development/test.
-- The transaction is rolled back: no invitations, email delivery or persistent fixtures.
begin;
do $tests$
declare n integer;
begin
  insert into auth.users(id, aud, role, email, email_confirmed_at)
    values ('70b30000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase3b-1@example.invalid', now()),
    ('70b30000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase3b-2@example.invalid', now()),
    ('70b30000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase3b-3@example.invalid', now()),
    ('70b30000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase3b-4@example.invalid', now()),
    ('70b30000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'phase3b-5@example.invalid', now());
  insert into public.profiles(id,display_name,active) values
    ('70b30000-0000-4000-8000-000000000001','Student A',true), ('70b30000-0000-4000-8000-000000000002','Student B',true),
    ('70b30000-0000-4000-8000-000000000003','Inactive student',false), ('70b30000-0000-4000-8000-000000000004','Owner',true);
  insert into public.profiles(id,display_name) values ('70b30000-0000-4000-8000-000000000005','Unapproved');
  if ((select active from public.profiles where id='70b30000-0000-4000-8000-000000000005') = false) is not true then raise exception 'FAIL: new profile inactive by default'; end if;
  insert into public.owners(user_id) values ('70b30000-0000-4000-8000-000000000004');
  begin
      insert into public.owners(user_id) values ('70b30000-0000-4000-8000-000000000002');
      raise exception 'FAIL: second owner prohibited';
    exception when unique_violation then null;
    end;
  insert into public.courses(id,title,published) values
    ('70b30000-0000-4000-8000-000000000011','Test course 11',true),
    ('70b30000-0000-4000-8000-000000000012','Test course 12',true),
    ('70b30000-0000-4000-8000-000000000013','Test course 13',false),
    ('70b30000-0000-4000-8000-000000000014','Test course 14',true),
    ('70b30000-0000-4000-8000-000000000015','Test course 15',true),
    ('70b30000-0000-4000-8000-000000000016','Test course 16',true),
    ('70b30000-0000-4000-8000-000000000017','Test course 17',true);
  insert into public.courses(id,title) values ('70b30000-0000-4000-8000-000000000018','Default draft');
  if ((select published from public.courses where id='70b30000-0000-4000-8000-000000000018') = false) is not true then raise exception 'FAIL: new course draft by default'; end if;
  insert into public.lessons(id,course_id,title,position,published) values
    ('70b30000-0000-4000-8000-000000000021','70b30000-0000-4000-8000-000000000011','Test lesson 21',0,true),
    ('70b30000-0000-4000-8000-000000000022','70b30000-0000-4000-8000-000000000011','Test lesson 22',1,false),
    ('70b30000-0000-4000-8000-000000000023','70b30000-0000-4000-8000-000000000012','Test lesson 23',0,true),
    ('70b30000-0000-4000-8000-000000000024','70b30000-0000-4000-8000-000000000013','Test lesson 24',0,true),
    ('70b30000-0000-4000-8000-000000000025','70b30000-0000-4000-8000-000000000014','Test lesson 25',0,true),
    ('70b30000-0000-4000-8000-000000000026','70b30000-0000-4000-8000-000000000015','Test lesson 26',0,true),
    ('70b30000-0000-4000-8000-000000000027','70b30000-0000-4000-8000-000000000016','Test lesson 27',0,true),
    ('70b30000-0000-4000-8000-000000000028','70b30000-0000-4000-8000-000000000017','Test lesson 28',0,true);
  insert into public.lessons(id,course_id,title,position) values ('70b30000-0000-4000-8000-000000000029','70b30000-0000-4000-8000-000000000011','Default lesson',2);
  if ((select published from public.lessons where id='70b30000-0000-4000-8000-000000000029') = false) is not true then raise exception 'FAIL: new lesson draft by default'; end if;
  insert into public.enrollments(user_id,course_id,granted_at,expires_at,revoked_at) values
    ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000011',now()-interval '1 day',null,null),
    ('70b30000-0000-4000-8000-000000000002','70b30000-0000-4000-8000-000000000012',now()-interval '1 day',null,null),
    ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000013',now()-interval '1 day',null,null),
    ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000014',now()-interval '2 days',now()-interval '1 day',null),
    ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000015',now()-interval '1 day',null,now()),
    ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000016',now()+interval '1 day',null,null),
    ('70b30000-0000-4000-8000-000000000003','70b30000-0000-4000-8000-000000000017',now()-interval '1 day',null,null),
    ('70b30000-0000-4000-8000-000000000005','70b30000-0000-4000-8000-000000000017',now()-interval '1 day',null,null);
  insert into public.lesson_progress(user_id,lesson_id,completed) values
    ('70b30000-0000-4000-8000-000000000002','70b30000-0000-4000-8000-000000000023',true), ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000025',true);
  insert into public.audit_events(actor_id,action,target_id) values ('70b30000-0000-4000-8000-000000000004','test_only','70b30000-0000-4000-8000-000000000011');

  set local role anon;
  begin
      perform 1 from public.courses;
      raise exception 'FAIL: anonymous course read denied';
    exception when insufficient_privilege then null;
    end;
  begin
      perform 1 from public.lessons;
      raise exception 'FAIL: anonymous lesson read denied';
    exception when insufficient_privilege then null;
    end;
  begin
      perform 1 from public.enrollments;
      raise exception 'FAIL: anonymous enrollment read denied';
    exception when insufficient_privilege then null;
    end;
  begin
      insert into public.lesson_progress(user_id,lesson_id) values ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000021');
      raise exception 'FAIL: anonymous progress insert denied';
    exception when insufficient_privilege then null;
    end;
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","is_anonymous":false}', true);
  if (auth.uid() = '70b30000-0000-4000-8000-000000000001'::uuid) is not true then raise exception 'FAIL: authenticated claim mapped to student'; end if;
  if ((select count(*) from public.profiles)=1) is not true then raise exception 'FAIL: profile isolation'; end if;
  if ((select count(*) from public.enrollments)=5) is not true then raise exception 'FAIL: enrollment isolation'; end if;
  if ((select count(*) from public.owners)=0) is not true then raise exception 'FAIL: student cannot see owner membership'; end if;
  if ((select count(*) from public.courses)=1) is not true then raise exception 'FAIL: only active published authorized course'; end if;
  if (exists (select 1 from public.courses where id='70b30000-0000-4000-8000-000000000011')) is not true then raise exception 'FAIL: granted access allowed'; end if;
  if (not exists (select 1 from public.courses where id='70b30000-0000-4000-8000-000000000012')) is not true then raise exception 'FAIL: other user''s course hidden'; end if;
  if (not exists (select 1 from public.courses where id='70b30000-0000-4000-8000-000000000013')) is not true then raise exception 'FAIL: unpublished course hidden'; end if;
  if (not exists (select 1 from public.courses where id='70b30000-0000-4000-8000-000000000014')) is not true then raise exception 'FAIL: expired enrollment denied'; end if;
  if (not exists (select 1 from public.courses where id='70b30000-0000-4000-8000-000000000015')) is not true then raise exception 'FAIL: revoked enrollment denied'; end if;
  if (not exists (select 1 from public.courses where id='70b30000-0000-4000-8000-000000000016')) is not true then raise exception 'FAIL: future enrollment denied'; end if;
  if ((select count(*) from public.lessons)=1) is not true then raise exception 'FAIL: only eligible published lesson visible'; end if;
  if (not exists (select 1 from public.lessons where id='70b30000-0000-4000-8000-000000000022')) is not true then raise exception 'FAIL: unpublished lesson hidden'; end if;
  if (not exists (select 1 from public.lessons where id='70b30000-0000-4000-8000-000000000024')) is not true then raise exception 'FAIL: published lesson in draft course hidden'; end if;
  if ((select count(*) from public.lesson_progress)=0) is not true then raise exception 'FAIL: other and expired progress hidden'; end if;
  insert into public.lesson_progress(user_id,lesson_id) values ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000021');
  if ((select count(*) from public.lesson_progress)=1) is not true then raise exception 'FAIL: own accessible progress insert allowed'; end if;
  update public.lesson_progress set completed=true where user_id='70b30000-0000-4000-8000-000000000001' and lesson_id='70b30000-0000-4000-8000-000000000021';
  if ((select completed from public.lesson_progress where user_id='70b30000-0000-4000-8000-000000000001' and lesson_id='70b30000-0000-4000-8000-000000000021')) is not true then raise exception 'FAIL: own completion update allowed'; end if;
  begin
      insert into public.lesson_progress(user_id,lesson_id) values ('70b30000-0000-4000-8000-000000000002','70b30000-0000-4000-8000-000000000021');
      raise exception 'FAIL: forged user progress denied';
    exception when insufficient_privilege then null;
    end;
  begin
      insert into public.lesson_progress(user_id,lesson_id) values ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000023');
      raise exception 'FAIL: unentitled lesson progress denied';
    exception when insufficient_privilege then null;
    end;
  begin
      insert into public.lesson_progress(user_id,lesson_id) values ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000022');
      raise exception 'FAIL: draft lesson progress denied';
    exception when insufficient_privilege then null;
    end;
  begin
      update public.lesson_progress set user_id='70b30000-0000-4000-8000-000000000002' where lesson_id='70b30000-0000-4000-8000-000000000021';
      raise exception 'FAIL: progress owner immutable';
    exception when insufficient_privilege then null;
    end;
  begin
      update public.lesson_progress set lesson_id='70b30000-0000-4000-8000-000000000023' where lesson_id='70b30000-0000-4000-8000-000000000021';
      raise exception 'FAIL: progress lesson immutable';
    exception when insufficient_privilege then null;
    end;
  update public.lesson_progress set completed=false where user_id='70b30000-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if (n=0) is not true then raise exception 'FAIL: other student''s progress update affects zero rows'; end if;
  begin
      delete from public.lesson_progress where user_id='70b30000-0000-4000-8000-000000000001';
      raise exception 'FAIL: student progress delete denied';
    exception when insufficient_privilege then null;
    end;
  begin
      update public.profiles set active=true where id='70b30000-0000-4000-8000-000000000001';
      raise exception 'FAIL: self approval denied';
    exception when insufficient_privilege then null;
    end;
  begin
      insert into public.owners(user_id) values ('70b30000-0000-4000-8000-000000000001');
      raise exception 'FAIL: owner escalation denied';
    exception when insufficient_privilege then null;
    end;
  begin
      insert into public.enrollments(user_id,course_id) values ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000012');
      raise exception 'FAIL: self enrollment denied';
    exception when insufficient_privilege then null;
    end;
  begin
      update public.enrollments set revoked_at=null where user_id='70b30000-0000-4000-8000-000000000001';
      raise exception 'FAIL: revocation bypass denied';
    exception when insufficient_privilege then null;
    end;
  begin
      update public.courses set published=true where id='70b30000-0000-4000-8000-000000000013';
      raise exception 'FAIL: student publication denied';
    exception when insufficient_privilege then null;
    end;
  begin
      perform 1 from public.audit_events;
      raise exception 'FAIL: audit read denied';
    exception when insufficient_privilege then null;
    end;
  begin
      insert into public.audit_events(actor_id,action) values ('70b30000-0000-4000-8000-000000000001','forged');
      raise exception 'FAIL: audit forgery denied';
    exception when insufficient_privilege then null;
    end;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","is_anonymous":true}', true);
  if ((select count(*) from public.profiles)=0 and (select count(*) from public.courses)=0 and (select count(*) from public.lessons)=0) is not true then raise exception 'FAIL: anonymous-auth JWT denied even with matching subject'; end if;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1","is_anonymous":false}', true);
  if ((select count(*) from public.courses)=1 and exists(select 1 from public.courses where id='70b30000-0000-4000-8000-000000000012')) is not true then raise exception 'FAIL: second student isolated'; end if;
  if ((select count(*) from public.lesson_progress)=1 and exists(select 1 from public.lesson_progress where lesson_id='70b30000-0000-4000-8000-000000000023')) is not true then raise exception 'FAIL: second student progress isolated'; end if;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1","is_anonymous":false}', true);
  if ((select count(*) from public.courses)=0 and (select count(*) from public.lessons)=0) is not true then raise exception 'FAIL: inactive profile denied despite enrollment'; end if;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1","is_anonymous":false}', true);
  if ((select count(*) from public.courses)=0) is not true then raise exception 'FAIL: unapproved profile denied despite enrollment'; end if;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1","is_anonymous":false}', true);
  if ((select count(*) from public.owners)=1) is not true then raise exception 'FAIL: owner can identify own membership'; end if;
  if ((select count(*) from public.courses)=0) is not true then raise exception 'FAIL: owner without enrollment has no client course access'; end if;
  begin
      insert into public.courses(title) values ('owner aal1');
      raise exception 'FAIL: owner aal1 administration denied';
    exception when insufficient_privilege then null;
    end;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2","is_anonymous":false}', true);
  begin
      insert into public.courses(title) values ('owner aal2');
      raise exception 'FAIL: owner aal2 direct administration denied until audited API';
    exception when insufficient_privilege then null;
    end;
  begin
      update public.profiles set active=true where id='70b30000-0000-4000-8000-000000000003';
      raise exception 'FAIL: owner aal2 direct student approval denied';
    exception when insufficient_privilege then null;
    end;
  begin
      perform 1 from public.audit_events;
      raise exception 'FAIL: owner aal2 direct audit access denied';
    exception when insufficient_privilege then null;
    end;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","is_anonymous":false}', true);
  if ((select count(*) from public.owners)=0) is not true then raise exception 'FAIL: student MFA does not create owner membership'; end if;
  begin
      insert into public.enrollments(user_id,course_id) values ('70b30000-0000-4000-8000-000000000001','70b30000-0000-4000-8000-000000000012');
      raise exception 'FAIL: student MFA cannot grant enrollment';
    exception when insufficient_privilege then null;
    end;
  reset role;

  -- Expire or revoke access while the same student claims remain unchanged.
  update public.enrollments set revoked_at=now() where user_id='70b30000-0000-4000-8000-000000000001' and course_id='70b30000-0000-4000-8000-000000000011';
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"70b30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","is_anonymous":false}', true);
  if ((select count(*) from public.courses)=0 and (select count(*) from public.lessons)=0 and (select count(*) from public.lesson_progress)=0) is not true then raise exception 'FAIL: existing claims cannot access newly revoked course, lessons, progress'; end if;
  update public.lesson_progress set completed=false where user_id='70b30000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if (n=0) is not true then raise exception 'FAIL: progress updates blocked after revocation'; end if;
  reset role;

  set local role service_role;
  if ((select count(*) from public.audit_events)=1) is not true then raise exception 'FAIL: trusted service can read audit'; end if;
  begin
      update public.audit_events set action='changed';
      raise exception 'FAIL: service audit update denied';
    exception when insufficient_privilege then null;
    end;
  begin
      delete from public.audit_events;
      raise exception 'FAIL: service audit delete denied';
    exception when insufficient_privilege then null;
    end;
  reset role;
end;
$tests$;
rollback;
select '57 assertions passed; all synthetic fixtures rolled back' as result;
