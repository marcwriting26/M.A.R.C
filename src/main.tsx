import { createRoot } from 'react-dom/client';
import './styles.css';
function App(){return <main className="min-h-screen grid place-items-center p-6"><section className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm"><p className="text-sm tracking-widest text-emerald-900">MARC / LEARNING PORTAL</p><h1 className="mt-5 text-4xl font-semibold">Develop your craft. Find your voice.</h1><p className="mt-4">A private learning space for MARC Writing students.</p><p className="mt-8 rounded-lg bg-amber-50 p-4 text-sm">Development preview. Sign-in and course access are not yet enabled.</p></section></main>};
createRoot(document.getElementById('root')!).render(<App/>);
