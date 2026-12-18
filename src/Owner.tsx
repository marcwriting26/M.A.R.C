import {useCallback,useEffect,useState,useRef,type FormEvent} from 'react';
import {supabase} from './supabase';
import type {OwnerData,Course,Lesson,Student,Enrollment} from './types';

type Action='set_student'|'save_course'|'save_lesson'|'grant_access'|'revoke_access';
const day=(value:string|null)=>value?new Date(value).toLocaleString():'No expiry';
const enrolled=(e:Enrollment)=>!e.revoked_at&&Date.parse(e.granted_at)<=Date.now()&&(!e.expires_at||Date.parse(e.expires_at)>Date.now());

export function OwnerPortal({signOut}:{signOut:()=>void}){
  const [data,setData]=useState<OwnerData|null>(null);
  const [tab,setTab]=useState('Overview');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [ok,setOk]=useState('');
  const [search,setSearch]=useState('');
  const [studentId,setStudentId]=useState('');
  const [courseId,setCourseId]=useState('');
  const [expiry,setExpiry]=useState('');
  const [editingCourse,setEditingCourse]=useState<Course|null>(null);
  const [editingLesson,setEditingLesson]=useState<Lesson|null>(null);
  const [courseForm,setCourseForm]=useState(false);
  const [lessonCourse,setLessonCourse]=useState('');
  const latest=useRef(0);
  const load=useCallback(async()=>{
    const request=++latest.current;
    try{
    const {data:response,error}=await supabase.rpc('marc_owner_action',{p_action:'list',p_input:{}});
    if(request!==latest.current)return false;
    if(error||!response){setData(null);setError('Owner access could not be verified. Sign out and sign in again with your authenticator.');return false}
    setData(response as OwnerData);setError('');return true;
    }catch{if(request===latest.current){setData(null);setError('Owner access could not be verified. Refresh or sign in again.')}return false}
  },[]);
  useEffect(()=>{void load();const focus=()=>void load();window.addEventListener('focus',focus);const interval=window.setInterval(()=>{if(document.visibilityState==='visible')void load()},30_000);return()=>{latest.current++;window.removeEventListener('focus',focus);window.clearInterval(interval)}},[load]);
  const run=async(action:Action,input:Record<string,unknown>)=>{
    if(busy)return false;
    setBusy(true);setOk('');setError('');
    try{
      const result=await supabase.rpc('marc_owner_action',{p_action:action,p_input:input});
      if(result.error){if(result.error.code==='42501'){latest.current++;setData(null);setError('Owner authorization expired. Sign in again.')}else setError('The change was rejected. Check the inputs and current student or course status.');return false}
      if(await load()){setOk('Change saved and recorded.');return true}
      return false;
    }catch{setData(null);setError('Connection interrupted. Refresh to verify the result.');return false}
    finally{setBusy(false)}
  };
  const saveStudent=(e:FormEvent<HTMLFormElement>,s:Student)=>{
    e.preventDefault();const f=new FormData(e.currentTarget);const active=f.has('active');
    if(active!==s.active&&!window.confirm(active?'Approve this verified student?':'Deactivate this student and block all courses?'))return;
    void run('set_student',{user_id:s.id,display_name:String(f.get('name')||''),active});
  };
  const saveCourse=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();const f=new FormData(e.currentTarget);
    if(await run('save_course',{id:editingCourse?.id,title:String(f.get('title')),description:String(f.get('description')||''),published:f.has('published')})){setCourseForm(false);setEditingCourse(null)}
  };
  const saveLesson=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();const f=new FormData(e.currentTarget);
    if(await run('save_lesson',{id:editingLesson?.id,course_id:lessonCourse,title:String(f.get('title')),position:Number(f.get('position')),published:f.has('published')})){setLessonCourse('');setEditingLesson(null)}
  };
  const grant=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();if(!studentId||!courseId)return;
    if(!window.confirm('Grant or renew this student’s course access?'))return;
    void run('grant_access',{user_id:studentId,course_id:courseId,expires_at:expiry?new Date(expiry).toISOString():null});
  };
  return <div className="shell"><aside><div className="brand">MARC.</div><p className="eyebrow">OWNER PORTAL</p><nav aria-label="Owner navigation">{['Overview','Students','Courses','Access','Audit'].map(t=><button disabled={!data} key={t} className={tab===t?'active':''} onClick={()=>{setTab(t);setOk('')}}>{t}</button>)}</nav><button className="exit" onClick={signOut}>Sign out</button></aside><main className="workspace"><header><span>OWNER DASHBOARD</span><span>Verified access required</span></header><h1>{tab}</h1>
    {error&&<p role="alert" className="notice">{error}</p>}{ok&&<p role="status" className="success">{ok}</p>}
    <button className="secondary" disabled={busy} onClick={()=>void load()}>Refresh records</button>
    {!data&&!error&&<p role="status">Verifying owner authorization…</p>}
    {data&&<>{data.limited&&<p className="notice">The record limit has been reached; contact your administrator for a full listing.</p>}
      {tab==='Overview'&&<><div className="stats"><article><small>Approved students</small><strong>{data.students.filter(s=>s.active).length}</strong></article><article><small>Published courses</small><strong>{data.courses.filter(c=>c.published).length}</strong></article><article><small>Current enrollments</small><strong>{data.enrollments.filter(enrolled).length}</strong></article></div><section className="panel"><h2>Manage your academy</h2><p>Approve verified student accounts, publish courses, and grant or revoke access.</p><button onClick={()=>setTab('Students')}>Manage students</button> <button onClick={()=>setTab('Courses')}>Manage courses</button></section></>}
      {tab==='Students'&&<section className="panel"><h2>Student accounts</h2><p className="notice">Email invitations will be enabled after the delivery and replay tests. An invited account appears here after creation in the authorized Supabase dashboard.</p><label>Search students<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name or email"/></label>{!data.students.length&&<p>No student accounts yet.</p>}{data.students.filter(s=>(s.display_name+' '+(s.email||'')).toLowerCase().includes(search.toLowerCase())).map(s=><form className="record" key={s.id+'-'+s.active+'-'+s.display_name} onSubmit={e=>saveStudent(e,s)}><strong>{s.email||'No email'}</strong><small>{s.confirmed?'Email confirmed':'Invitation not accepted'} · {s.active?'Approved':'Pending or inactive'}</small><label>Display name<input name="name" maxLength={120} defaultValue={s.display_name}/></label><label className="check"><input name="active" type="checkbox" defaultChecked={s.active} disabled={!s.confirmed}/>Approved for learning</label><button disabled={busy}>Save student</button></form>)}</section>}
      {tab==='Courses'&&<section className="panel"><h2>Course catalogue</h2><button onClick={()=>{setEditingCourse(null);setCourseForm(true)}}>New course</button>{courseForm&&<form key={editingCourse?.id||'new'} className="record" onSubmit={saveCourse}><h3>{editingCourse?'Edit course':'New course'}</h3><label>Title<input required name="title" maxLength={160} defaultValue={editingCourse?.title}/></label><label>Description<textarea name="description" maxLength={4000} defaultValue={editingCourse?.description}/></label><label className="check"><input type="checkbox" name="published" defaultChecked={editingCourse?.published}/>Published</label><button disabled={busy}>Save course</button><button type="button" className="secondary" onClick={()=>setCourseForm(false)}>Cancel</button></form>}
      {data.courses.map(c=><article key={c.id} className="record"><h3>{c.title}</h3><p>{c.published?'Published':'Draft'}</p><button className="secondary" onClick={()=>{setEditingCourse(c);setCourseForm(true)}}>Edit course</button><button className="secondary" onClick={()=>{setLessonCourse(c.id);setEditingLesson(null)}}>Add lesson</button>{data.lessons.filter(l=>l.course_id===c.id).map(l=><div className="row-entry" key={l.id}><span>{l.position+1}. {l.title} · {l.published?'Published':'Draft'}</span><button className="secondary" onClick={()=>{setLessonCourse(c.id);setEditingLesson(l)}}>Edit</button></div>)}{lessonCourse===c.id&&<form className="record" key={editingLesson?.id||'new-lesson'} onSubmit={saveLesson}><label>Lesson title<input name="title" maxLength={160} required defaultValue={editingLesson?.title}/></label><label>Position (starts at 0)<input name="position" type="number" required min={0} max={10000} defaultValue={editingLesson?.position??Math.max(-1,...data.lessons.filter(l=>l.course_id===c.id).map(l=>l.position))+1}/></label><label className="check"><input name="published" type="checkbox" defaultChecked={editingLesson?.published}/>Published</label><button disabled={busy}>Save lesson</button><button type="button" className="secondary" onClick={()=>setLessonCourse('')}>Cancel</button></form>}</article>)}</section>}
      {tab==='Access'&&<section className="panel"><h2>Grant course access</h2><form onSubmit={grant}><label>Student<select required value={studentId} onChange={e=>setStudentId(e.target.value)}><option value="">Select a verified, approved student</option>{data.students.filter(s=>s.active&&s.confirmed).map(s=><option value={s.id} key={s.id}>{s.display_name||s.email}</option>)}</select></label><label>Course<select required value={courseId} onChange={e=>setCourseId(e.target.value)}><option value="">Select course</option>{data.courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>Optional expiration (local date and time)<input type="datetime-local" value={expiry} onChange={e=>setExpiry(e.target.value)}/></label><button disabled={busy||!studentId||!courseId}>Grant access</button></form><h2>Enrollments</h2>{!data.enrollments.length&&<p>No enrollments yet.</p>}{data.enrollments.map(e=><div className="record" key={e.user_id+e.course_id}><strong>{data.students.find(s=>s.id===e.user_id)?.email||'Student'}</strong><p>{data.courses.find(c=>c.id===e.course_id)?.title||'Course'} · {enrolled(e)?'Current':e.revoked_at?'Revoked':'Expired'} · {day(e.expires_at)}</p>{!e.revoked_at&&<button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Revoke access to this course immediately?'))void run('revoke_access',{user_id:e.user_id,course_id:e.course_id})}}>Revoke access</button>}</div>)}</section>}
      {tab==='Audit'&&<section className="panel"><h2>Recent changes</h2>{!data.audit.length&&<p>No administrative changes recorded yet.</p>}{data.audit.map(a=><div key={a.id} className="record"><strong>{a.action.replaceAll('_',' ')}</strong><small>{new Date(a.created_at).toLocaleString()}</small></div>)}</section>}
    </>}
  </main></div>
}
