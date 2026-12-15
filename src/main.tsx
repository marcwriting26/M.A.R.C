import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
const lessons=['Welcome to the workshop','Finding your voice','Structuring your ideas','Editing with intention'];
const pages=['Overview','My courses','Classroom','Live classes','Owner dashboard','Students','Manage courses'] as const;
type Page=typeof pages[number];
function App(){
 const [page,setPage]=useState<Page|null>(null);
 const [lesson,setLesson]=useState(0);
 const [done,setDone]=useState<number[]>([]);
 const [query,setQuery]=useState('');
 const [invite,setInvite]=useState(false);
 const progress=Math.round(done.length/lessons.length*100);
 const go=(p:Page)=>{setPage(p);setQuery('');setInvite(false)};
 const course=<article className="course"><span className="eyebrow">SAMPLE COURSE / 01</span><h2>The art of writing</h2><p>Explore the foundations of thoughtful, effective writing.</p><progress value={progress} max={100} aria-label="Demo course progress"/><p>{progress}% complete</p><button onClick={()=>go('Classroom')}>Continue learning</button></article>;
 if(!page)return <main className="welcome"><section className="intro"><span className="brand">MARC.</span><p className="eyebrow">THE WRITING ACADEMY</p><h1>Develop your craft.<br/>Find your voice.</h1><p>A dedicated space for learning, reflection and growth.</p></section><section className="login"><span className="eyebrow">PRIVATE LEARNING PORTAL</span><h2>Welcome to MARC</h2><p>Access is by invitation only.</p><label>Email address<input type="email" disabled placeholder="you@example.com"/></label><label>Password<input type="password" disabled placeholder="Not enabled"/></label><p className="notice">Prototype only. Real sign-in and invitations are not connected.</p><button onClick={()=>go('Overview')}>Explore student preview</button><button className="secondary" onClick={()=>go('Owner dashboard')}>Explore owner preview</button></section></main>;
 return <div className="shell"><aside><div className="brand">MARC.</div><p className="eyebrow">LEARNING PORTAL</p><nav aria-label="Preview navigation">{pages.map(p=><button key={p} aria-current={page===p?'page':undefined} className={page===p?'active':''} onClick={()=>go(p)}>{p}</button>)}</nav><button className="exit" onClick={()=>setPage(null)}>Exit preview</button></aside><main className="workspace"><header><span>DEVELOPMENT PREVIEW</span><span>Sample account</span></header><h1>{page}</h1><p className="notice">Demonstration data only. Changes are not saved to a server.</p>
 {page==='Overview'&&<><h2>Welcome back, writer.</h2><div className="stats"><article><small>Sample courses</small><strong>1</strong></article><article><small>Lessons completed</small><strong>{done.length}/{lessons.length}</strong></article></div>{course}</>}
 {page==='My courses'&&course}
 {page==='Classroom'&&<div className="classroom"><section><h2>{lessons[lesson]}</h2><div className="player"><span>Recording unavailable</span><small>Protected playback integration pending</small></div><button onClick={()=>setDone(d=>d.includes(lesson)?d:d.concat(lesson))} disabled={done.includes(lesson)}>{done.includes(lesson)?'Completed in preview':'Mark sample lesson complete'}</button></section><section className="panel"><h2>Curriculum</h2>{lessons.map((l,i)=><button className="lesson" aria-current={i===lesson?'step':undefined} key={l} onClick={()=>setLesson(i)}>{i+1}. {l}{done.includes(i)?' — done':''}</button>)}</section></div>}
 {page==='Live classes'&&<section className="panel"><h2>Upcoming workshops</h2><p>No sample sessions scheduled. Zoom access will require an active enrollment.</p></section>}
 {page==='Owner dashboard'&&<><div className="stats"><article><small>Sample courses</small><strong>1</strong></article><article><small>Sample lessons</small><strong>4</strong></article><article><small>Real enrollments</small><strong>0</strong></article></div><section className="panel"><h2>Manage your academy</h2><button onClick={()=>go('Students')}>Student management</button> <button onClick={()=>go('Manage courses')}>Course management</button></section></>}
 {page==='Students'&&<section className="panel"><h2>Student directory</h2><label>Search sample students<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by name"/></label><p>{'Sample Student'.toLowerCase().includes(query.toLowerCase())?'Sample Student — demonstration enrollment':'No matching sample students'}</p><button onClick={()=>setInvite(!invite)}> {invite?'Close invitation preview':'Preview invitation form'}</button>{invite&&<div><label>Student email<input type="email" disabled placeholder="student@example.com"/></label><button disabled>Send invitation (not connected)</button></div>}</section>}
 {page==='Manage courses'&&<section className="panel"><h2>The art of writing</h2><p>Sample course · 4 lessons</p><button disabled>Create course (backend pending)</button><button disabled>Upload recording (backend pending)</button></section>}
 </main></div>
}
createRoot(document.getElementById('root')!).render(<App/>);
