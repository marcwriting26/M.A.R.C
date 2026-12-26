import { useState } from "react";
import {
  BookOpen,
  LayoutDashboard,
  Users,
  CalendarDays,
  Play,
  LockKeyhole,
} from "lucide-react";
import { Brand, PortalLayout } from "./ui";
const lessons = [
  "Welcome to the workshop",
  "Finding your voice",
  "Structuring your ideas",
  "Editing with intention",
];
const pages = [
  "Overview",
  "My courses",
  "Classroom",
  "Live classes",
  "Owner dashboard",
  "Students",
  "Manage courses",
] as const;
type Page = (typeof pages)[number];
export function Demo({ exit }: { exit: () => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const [lesson, setLesson] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [invite, setInvite] = useState(false);
  const progress = Math.round((done.length / lessons.length) * 100);
  const go = (p: Page) => {
    setPage(p);
    setQuery("");
    setInvite(false);
  };
  const course = (
    <article className="learning-hero">
      <div>
        <span className="eyebrow">SAMPLE COURSE / 01</span>
        <h2>The art of writing</h2>
        <p>Explore the foundations of thoughtful, effective writing.</p>
        <p className="progress-caption">
          {done.length} of {lessons.length} lessons completed · {progress}%
        </p>
        <button className="light-button" onClick={() => go("Classroom")}>
          <Play size={18} aria-hidden="true" />
          Continue learning
        </button>
      </div>
      <div className="writers-note">
        <span className="eyebrow">THE WRITER’S NOTEBOOK</span>
        <p>
          Make every
          <br />
          word count.
        </p>
      </div>
    </article>
  );
  if (!page)
    return (
      <main className="welcome">
        <section className="intro">
          <Brand />
          <p className="eyebrow">WRITING ACADEMY</p>
          <div className="intro-story">
            <h1>
              Find your voice.
              <br />
              Shape your story.
            </h1>
            <p>A thoughtful space to learn, practise and grow as a writer.</p>
          </div>
        </section>
        <section className="auth-content">
          <div className="mobile-brand">
            <Brand />
          </div>
          <p className="eyebrow auth-wordmark">MARC LEARNING PORTAL</p>
          <div className="login">
            <span className="eyebrow">FICTIONAL PREVIEW</span>
            <h2>A look inside MARC.</h2>
            <p>
              Explore the learning space and owner workspace with sample
              content.
            </p>
            <p className="notice">
              Fictional preview. No real accounts or data are used here. Changes
              are not saved.
            </p>
            <button onClick={() => go("Overview")}>
              <BookOpen size={18} aria-hidden="true" />
              Explore student preview
            </button>
            <button className="secondary" onClick={() => go("Owner dashboard")}>
              <LayoutDashboard size={18} aria-hidden="true" />
              Explore owner preview
            </button>
            <button className="text-button" onClick={exit}>
              Return to sign-in
            </button>
          </div>
        </section>
      </main>
    );
  const owner = ["Owner dashboard", "Students", "Manage courses"].includes(
    page,
  );
  const navigation = owner ? pages.slice(4) : pages.slice(0, 4);
  const icons = {
    Overview: LayoutDashboard,
    "My courses": BookOpen,
    Classroom: Play,
    "Live classes": CalendarDays,
    "Owner dashboard": LayoutDashboard,
    Students: Users,
    "Manage courses": BookOpen,
  };
  return (
    <PortalLayout
      owner={owner}
      name="Sample account"
      signOut={() => setPage(null)}
      items={navigation.map((p) => ({
        label: p,
        icon: icons[p],
        active: page === p,
        onClick: () => go(p),
      }))}
    >
      <div className="page-heading">
        <span className="eyebrow">DEVELOPMENT PREVIEW</span>
        <h1>{page}</h1>
      </div>
      <p className="notice">
        Demonstration data only. Changes are not saved to a server.
      </p>
      {page === "Overview" && (
        <>
          <h2>Welcome back, writer.</h2>
          <div className="stats">
            <article>
              <small>Sample courses</small>
              <strong>1</strong>
            </article>
            <article>
              <small>Lessons completed</small>
              <strong>
                {done.length}/{lessons.length}
              </strong>
            </article>
          </div>
          {course}
        </>
      )}
      {page === "My courses" && course}
      {page === "Classroom" && (
        <div className="classroom">
          <section>
            <h2>{lessons[lesson]}</h2>
            <div className="player">
              <LockKeyhole size={28} aria-hidden="true" />
              <span>Recording unavailable</span>
              <small>Protected playback integration pending</small>
            </div>
            <button
              onClick={() =>
                setDone((d) => (d.includes(lesson) ? d : d.concat(lesson)))
              }
              disabled={done.includes(lesson)}
            >
              {done.includes(lesson)
                ? "Completed in preview"
                : "Mark sample lesson complete"}
            </button>
          </section>
          <section className="panel">
            <h2>Curriculum</h2>
            {lessons.map((l, i) => (
              <button
                className="lesson"
                aria-current={i === lesson ? "step" : undefined}
                key={l}
                onClick={() => setLesson(i)}
              >
                {i + 1}. {l}
                {done.includes(i) ? " — done" : ""}
              </button>
            ))}
          </section>
        </div>
      )}
      {page === "Live classes" && (
        <section className="panel">
          <h2>Upcoming workshops</h2>
          <p>
            No sample sessions scheduled. Zoom access will require an active
            enrollment.
          </p>
        </section>
      )}
      {page === "Owner dashboard" && (
        <>
          <div className="stats">
            <article>
              <small>Sample courses</small>
              <strong>1</strong>
            </article>
            <article>
              <small>Sample lessons</small>
              <strong>4</strong>
            </article>
            <article>
              <small>Real enrollments</small>
              <strong>0</strong>
            </article>
          </div>
          <section className="panel">
            <h2>Manage your academy</h2>
            <button onClick={() => go("Students")}>
              Student management
            </button>{" "}
            <button onClick={() => go("Manage courses")}>
              Course management
            </button>
          </section>
        </>
      )}
      {page === "Students" && (
        <section className="panel">
          <h2>Student directory</h2>
          <label>
            Search sample students
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name"
            />
          </label>
          <p>
            {"Sample Student".toLowerCase().includes(query.toLowerCase())
              ? "Sample Student — demonstration enrollment"
              : "No matching sample students"}
          </p>
          <button onClick={() => setInvite(!invite)}>
            {" "}
            {invite ? "Close invitation preview" : "Preview invitation form"}
          </button>
          {invite && (
            <div>
              <label>
                Student email
                <input
                  type="email"
                  disabled
                  placeholder="student@example.com"
                />
              </label>
              <button disabled>Send invitation (not connected)</button>
            </div>
          )}
        </section>
      )}
      {page === "Manage courses" && (
        <section className="panel">
          <h2>The art of writing</h2>
          <p>Sample course · 4 lessons</p>
          <button disabled>Create course (backend pending)</button>
          <button disabled>Upload recording (backend pending)</button>
        </section>
      )}
    </PortalLayout>
  );
}
