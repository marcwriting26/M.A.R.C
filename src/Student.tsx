import {useEffect,useState,useCallback,useRef} from 'react';
import {supabase} from './supabase';
import type {Course,Lesson,Progress,Profile} from './types';

type LearningData={courses:Course[];lessons:Lesson[];progress:Progress[]};
export function StudentPortal({profile,signOut}:{profile:Profile;signOut:()=>void}){
  const [data,setData]=useState<LearningData|null>(null);
  const [error,setError]=useState('');
  const [courseId,setCourseId]=useState('');
  const [lessonId,setLessonId]=useState('');
  const [busy,setBusy]=useState(false);
  const latest=useRef(0);
  const load=useCallback(async()=>{
    const request=++latest.current;
    try{
    const [c,l,p]=await Promise.all([
      supabase.from('courses').select('id,title,description,published').order('title'),
      supabase.from('lessons').select('id,course_id,title,position,published').order('position'),
      supabase.from('lesson_progress').select('user_id,lesson_id,completed').eq('user_id',profile.id)
    ]);
    if(request!==latest.current)return;
    if(c.error||l.error||p.error){setData(null);setError('Unable to load your current access. Please try again.');return;}
    setData({courses:c.data as Course[], lessons:l.data as Lesson[],progress:p.data as Progress[]});setError('');
    }catch{if(request===latest.current){setData(null);setError('Unable to load your current access. Please try again.')}}
  },[profile.id]);
  useEffect(()=>{
    void load();
    const interval=window.setInterval(()=>{if(document.visibilityState==='visible')void load()},30_000);
    const onFocus=()=>{void load()};window.addEventListener('focus',onFocus);
    return ()=>{latest.current++;window.clearInterval(interval);window.removeEventListener('focus',onFocus)};
  },[load]);
  const course=data?.courses.find(c=>c.id===courseId);
  const lessons=data?.lessons.filter(l=>l.course_id===course?.id)||[];
  const selected=lessons.find(l=>l.id===lessonId)||lessons[0];
  const complete=async()=>{
    if(!data||!selected||busy)return;
    setBusy(true);
    try{
    const existing=data.progress.find(p=>p.lesson_id===selected.id);
    const result=existing
      ?await supabase.from('lesson_progress').update({completed:true}).eq('user_id',profile.id).eq('lesson_id',selected.id).select('lesson_id')
      :await supabase.from('lesson_progress').insert({user_id:profile.id,lesson_id:selected.id,completed:true}).select('lesson_id');
    await load();
    if(result.error||!result.data?.length)setError('Progress could not be saved. Your course access may have changed.');
    }catch{setData(null);setError('Unable to verify access. Refresh your courses before retrying.')}finally{setBusy(false)}
  };
  return <div className="shell"><aside><div className="brand">MARC.</div><p className="eyebrow">LEARNING PORTAL</p><nav aria-label="Student navigation"><button className={!course?'active':''} onClick={()=>{setCourseId('');setLessonId('')}}>My courses</button>{course&&<span className="eyebrow current-course">{course.title}</span>}</nav><button className="exit" onClick={signOut}>Sign out</button></aside>
    <main className="workspace"><header><span>STUDENT PORTAL</span><span>{profile.display_name||'Student'}</span></header>
      <h1>{course?course.title:'My courses'}</h1>
      {error&&<p role="alert" className="notice">{error}</p>}
      {!data&&!error&&<p role="status">Checking your course access…</p>}
      <button className="secondary" onClick={()=>void load()}>Refresh access</button>
      {data&&!course&&(data.courses.length?data.courses.map(c=>{
        const ls=data.lessons.filter(l=>l.course_id===c.id);const done=ls.filter(l=>data.progress.some(p=>p.lesson_id===l.id&&p.completed)).length;const percent=ls.length?Math.round(done/ls.length*100):0;
        return <article key={c.id} className="course"><h2>{c.title}</h2><p>{c.description}</p><progress value={percent} max={100} aria-label="Course progress"/><p>{done} of {ls.length} published lessons completed</p><button onClick={()=>{setCourseId(c.id);setLessonId('')}}>Open course</button></article>
      }):<section className="panel"><h2>No available courses</h2><p>Your course owner must grant access before lessons become available.</p></section>)}
      {course&&<><p>{course.description}</p>{selected?<div className="classroom"><section><h2>{selected.title}</h2><div className="player"><span>Recording not yet available</span><small>Protected playback will be enabled after verification.</small></div><button disabled={busy||data?.progress.some(p=>p.lesson_id===selected.id&&p.completed)} onClick={()=>void complete()}>{data?.progress.some(p=>p.lesson_id===selected.id&&p.completed)?'Completed':'Mark lesson complete'}</button></section><section className="panel"><h2>Lessons</h2>{lessons.map(l=><button className="lesson" key={l.id} aria-current={selected.id===l.id?'step':undefined} onClick={()=>setLessonId(l.id)}>{l.title}{data?.progress.some(p=>p.lesson_id===l.id&&p.completed)?' — completed':''}</button>)}</section></div>:<p>No published lessons yet.</p>}</>}
    </main></div>
}
