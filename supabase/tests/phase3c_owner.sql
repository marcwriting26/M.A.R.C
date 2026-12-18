-- Run on empty MARC development/test only. Synthetic fixtures roll back.
begin;
do $test$
declare cid uuid; lid uuid; data jsonb;
begin
 insert into auth.users(id,aud,role,email,email_confirmed_at,is_anonymous,created_at) values
 ('83c30000-0000-4000-8000-000000000001','authenticated','authenticated','owner-test@example.invalid',now(),false,now()),
 ('83c30000-0000-4000-8000-000000000002','authenticated','authenticated','student-test@example.invalid',now(),false,now()),
 ('83c30000-0000-4000-8000-000000000003','authenticated','authenticated','unconfirmed-test@example.invalid',null,false,now());
 insert into public.profiles(id,display_name,active) values ('83c30000-0000-4000-8000-000000000001','Owner test',true);
 insert into public.owners(user_id) values ('83c30000-0000-4000-8000-000000000001');
 insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at) values
 ('83c30000-0000-4000-8000-000000000011','83c30000-0000-4000-8000-000000000001','totp','verified',now(),now()),
 ('83c30000-0000-4000-8000-000000000012','83c30000-0000-4000-8000-000000000002','totp','verified',now(),now()),
 ('83c30000-0000-4000-8000-000000000013','83c30000-0000-4000-8000-000000000001','totp','unverified',now(),now());
 insert into auth.sessions(id,user_id,factor_id,aal,created_at,updated_at,not_after) values
 ('83c30000-0000-4000-8000-000000000021','83c30000-0000-4000-8000-000000000001','83c30000-0000-4000-8000-000000000011','aal2',now(),now(),now()+interval '1 hour'),
 ('83c30000-0000-4000-8000-000000000022','83c30000-0000-4000-8000-000000000002','83c30000-0000-4000-8000-000000000012','aal2',now(),now(),now()+interval '1 hour'),
 ('83c30000-0000-4000-8000-000000000023','83c30000-0000-4000-8000-000000000001','83c30000-0000-4000-8000-000000000011','aal2',now(),now(),now()-interval '1 minute'),
 ('83c30000-0000-4000-8000-000000000024','83c30000-0000-4000-8000-000000000001','83c30000-0000-4000-8000-000000000013','aal2',now(),now(),now()+interval '1 hour'),
 ('83c30000-0000-4000-8000-000000000025','83c30000-0000-4000-8000-000000000001','83c30000-0000-4000-8000-000000000011','aal1',now(),now(),now()+interval '1 hour'),
 ('83c30000-0000-4000-8000-000000000026','83c30000-0000-4000-8000-000000000001','83c30000-0000-4000-8000-000000000011','aal2',now(),now(),now()+interval '1 hour');
 insert into auth.mfa_amr_claims(id,session_id,created_at,updated_at,authentication_method)
 select gen_random_uuid(),id,now(),now(),'totp' from auth.sessions where id in ('83c30000-0000-4000-8000-000000000021','83c30000-0000-4000-8000-000000000022','83c30000-0000-4000-8000-000000000023','83c30000-0000-4000-8000-000000000024','83c30000-0000-4000-8000-000000000025');
 set local role anon;
 begin perform public.marc_owner_action('list'); raise exception 'FAIL: anonymous denied'; exception when insufficient_privilege then null; end;
 reset role;
 set local role authenticated;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000022","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: non-owner AAL2 denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: AAL1 claim denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000022","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: foreign session denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000999","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: missing session denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000023","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: expired session denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000024","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: unverified factor denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000025","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: DB AAL1 session denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000026","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: missing TOTP method denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":true}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: anonymous claim denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); data:=public.marc_owner_action('list');
 if (jsonb_array_length(data->'students')=2) is not true then raise exception 'FAIL: owner sees students only'; end if;
 if (jsonb_array_length(data->'courses')=0) is not true then raise exception 'FAIL: empty course list'; end if;
 begin perform public.marc_owner_action('set_student',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000003','active',true,'display_name','Unconfirmed')); raise exception 'FAIL: unconfirmed student denial'; exception when invalid_parameter_value then null; end;
 begin perform public.marc_owner_action('set_student',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000001','active',false,'display_name','Owner')); raise exception 'FAIL: owner profile mutation denied'; exception when invalid_parameter_value then null; end;
 perform public.marc_owner_action('set_student',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000002','active',true,'display_name','Test student'));
 data:=public.marc_owner_action('save_course',jsonb_build_object('title','Test course','description','draft','published',false));cid:=(data->>'id')::uuid;
 if (cid is not null) is not true then raise exception 'FAIL: course created'; end if;
 data:=public.marc_owner_action('save_course',jsonb_build_object('id',cid,'title','Edited course','description','published','published',true));
 if ((data->>'published')::boolean) is not true then raise exception 'FAIL: course published'; end if;
 data:=public.marc_owner_action('save_lesson',jsonb_build_object('course_id',cid,'title','Test lesson','position',0,'published',true));lid:=(data->>'id')::uuid;
 if (lid is not null) is not true then raise exception 'FAIL: lesson created'; end if;
 begin perform public.marc_owner_action('grant_access',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000002','course_id',cid,'expires_at',now()-interval '1 hour')); raise exception 'FAIL: past expiry denied'; exception when invalid_parameter_value then null; end;
 perform public.marc_owner_action('grant_access',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000002','course_id',cid));
 data:=public.marc_owner_action('list');
 if (jsonb_array_length(data->'enrollments')=1 and jsonb_array_length(data->'audit')=5) is not true then raise exception 'FAIL: audit atomic'; end if;
 begin insert into public.courses(title) values ('bypass'); raise exception 'FAIL: direct admin writes denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000022","is_anonymous":false}',true); if ((select count(*) from public.courses)=1 and (select count(*) from public.lessons)=1) is not true then raise exception 'FAIL: student gains enrolled access'; end if;
 begin perform public.marc_owner_action('save_course',jsonb_build_object('title','forged','published',true)); raise exception 'FAIL: student admin mutation denied'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); perform public.marc_owner_action('revoke_access',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000002','course_id',cid));
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000022","is_anonymous":false}',true); if ((select count(*) from public.courses)=0 and (select count(*) from public.lessons)=0) is not true then raise exception 'FAIL: revocation effective with same JWT'; end if;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); perform public.marc_owner_action('grant_access',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000002','course_id',cid,'expires_at',now()+interval '1 day'));
 perform public.marc_owner_action('set_student',jsonb_build_object('user_id','83c30000-0000-4000-8000-000000000002','active',false,'display_name','Test student'));
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000022","is_anonymous":false}',true); if ((select count(*) from public.courses)=0) is not true then raise exception 'FAIL: inactive student denied'; end if;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); begin perform public.marc_owner_action('invalid'); raise exception 'FAIL: invalid action denied'; exception when invalid_parameter_value then null; end;
 reset role;
 if ((select count(*) from public.audit_events)=8) is not true then raise exception 'FAIL: eight successful mutations audited'; end if;
 if ((select count(*) from public.audit_events where actor_id='83c30000-0000-4000-8000-000000000001' and details<>'{}'::jsonb)=8) is not true then raise exception 'FAIL: audit records include actor and results'; end if;
 update public.profiles set active=false where id='83c30000-0000-4000-8000-000000000001';
 set local role authenticated;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: inactive owner denied'; exception when insufficient_privilege then null; end;
 reset role;
 update public.profiles set active=true where id='83c30000-0000-4000-8000-000000000001';
 delete from auth.mfa_amr_claims where session_id='83c30000-0000-4000-8000-000000000021';
 set local role authenticated;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: removed TOTP method denied'; exception when insufficient_privilege then null; end;
 reset role;
 delete from auth.sessions where id='83c30000-0000-4000-8000-000000000021';
 set local role authenticated;
 perform set_config('request.jwt.claims','{"sub":"83c30000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","session_id":"83c30000-0000-4000-8000-000000000021","is_anonymous":false}',true); begin perform public.marc_owner_action('list'); raise exception 'FAIL: invalidated session denied'; exception when insufficient_privilege then null; end;
 reset role;
end;
$test$;
rollback;
select '30 owner-management assertions passed; all fixtures rolled back' as result;
