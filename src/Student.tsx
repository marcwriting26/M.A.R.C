import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "./supabase";
import type { Course, Lesson, Progress, Profile } from "./types";
import {
  BookOpen,
  UserRound,
  RefreshCw,
  Play,
  Check,
  ArrowLeft,
  LockKeyhole,
} from "lucide-react";
import { PortalLayout, EmptyState, Support } from "./ui";

type LearningData = {
  courses: Course[];
  lessons: Lesson[];
  progress: Progress[];
};
export function StudentPortal({
  profile,
  signOut,
}: {
  profile: Profile;
  signOut: () => void;
}) {
  const [data, setData] = useState<LearningData | null>(null);
  const [error, setError] = useState("");
  const [courseId, setCourseId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"learning" | "account">("learning");
  const latest = useRef(0);
  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const [c, l, p] = await Promise.all([
        supabase
          .from("courses")
          .select("id,title,description,published")
          .order("title"),
        supabase
          .from("lessons")
          .select("id,course_id,title,position,published")
          .order("position"),
        supabase
          .from("lesson_progress")
          .select("user_id,lesson_id,completed")
          .eq("user_id", profile.id),
      ]);
      if (request !== latest.current) return;
      if (c.error || l.error || p.error) {
        setData(null);
        setError("Unable to load your current access. Please try again.");
        return;
      }
      setData({
        courses: c.data as Course[],
        lessons: l.data as Lesson[],
        progress: p.data as Progress[],
      });
      setError("");
    } catch {
      if (request === latest.current) {
        setData(null);
        setError("Unable to load your current access. Please try again.");
      }
    }
  }, [profile.id]);
  useEffect(() => {
    void load();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30_000);
    const onFocus = () => {
      void load();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      latest.current++;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);
  const course = data?.courses.find((c) => c.id === courseId);
  const lessons = data?.lessons.filter((l) => l.course_id === course?.id) || [];
  const selected = lessons.find((l) => l.id === lessonId) || lessons[0];
  const complete = async () => {
    if (!data || !selected || busy) return;
    setBusy(true);
    try {
      const existing = data.progress.find((p) => p.lesson_id === selected.id);
      const result = existing
        ? await supabase
            .from("lesson_progress")
            .update({ completed: true })
            .eq("user_id", profile.id)
            .eq("lesson_id", selected.id)
            .select("lesson_id")
        : await supabase
            .from("lesson_progress")
            .insert({
              user_id: profile.id,
              lesson_id: selected.id,
              completed: true,
            })
            .select("lesson_id");
      await load();
      if (result.error || !result.data?.length)
        setError(
          "Progress could not be saved. Your course access may have changed.",
        );
    } catch {
      setData(null);
      setError(
        "Unable to verify access. Refresh your courses before retrying.",
      );
    } finally {
      setBusy(false);
    }
  };
  const openCourse = (id: string) => {
    setTab("learning");
    setCourseId(id);
    setLessonId("");
  };
  const courseProgress = (c: Course) => {
    const ls = data?.lessons.filter((l) => l.course_id === c.id) || [];
    const done = ls.filter((l) =>
      data?.progress.some((p) => p.lesson_id === l.id && p.completed),
    ).length;
    return {
      lessons: ls,
      done,
      percent: ls.length ? Math.round((done / ls.length) * 100) : 0,
    };
  };
  const featured = data?.courses[0];
  const featuredProgress = featured ? courseProgress(featured) : null;
  return (
    <PortalLayout
      name={profile.display_name || "Student"}
      signOut={signOut}
      items={[
        {
          label: "My courses",
          icon: BookOpen,
          active: tab === "learning",
          onClick: () => {
            setTab("learning");
            setCourseId("");
            setLessonId("");
          },
        },
        {
          label: "Account",
          icon: UserRound,
          active: tab === "account",
          onClick: () => setTab("account"),
        },
      ]}
    >
      <div className="page-heading">
        <span className="eyebrow">
          {tab === "account" ? "YOUR ACCOUNT" : "MY LEARNING"}
        </span>
        <h1>
          {tab === "account"
            ? "Your learning account"
            : course
              ? course.title
              : `Welcome back${profile.display_name ? ", " + profile.display_name.split(" ")[0] : ", writer"}.`}
        </h1>
        <p>
          {tab === "account"
            ? "A space for your writing journey."
            : course
              ? course.description
              : "Keep showing up. Your next chapter starts here."}
        </p>
      </div>
      {tab === "account" ? (
        <section className="panel account-panel">
          <UserRound size={28} aria-hidden="true" />
          <h2>{profile.display_name || "Student"}</h2>
          <p>
            Your account is approved for learning. Course access is managed
            separately by the course owner.
          </p>
          <Support />
        </section>
      ) : (
        <>
          <div className="toolbar">
            {course && (
              <button
                className="text-button"
                onClick={() => {
                  setCourseId("");
                  setLessonId("");
                }}
              >
                <ArrowLeft size={18} aria-hidden="true" />
                All courses
              </button>
            )}
            <button className="text-button" onClick={() => void load()}>
              <RefreshCw size={16} aria-hidden="true" />
              Refresh access
            </button>
          </div>
          {error && (
            <p role="alert" className="notice">
              {error}
            </p>
          )}
          {!data && !error && (
            <p role="status" className="loading-state">
              Checking your course access…
            </p>
          )}
          {data &&
            !course &&
            (featured && featuredProgress ? (
              <>
                <article className="learning-hero">
                  <div>
                    <span className="eyebrow">
                      {featuredProgress.done
                        ? "CONTINUE LEARNING"
                        : "YOUR NEXT CHAPTER"}
                    </span>
                    <h2>{featured.title}</h2>
                    <p>{featured.description}</p>
                    <p className="progress-caption">
                      {featuredProgress.done} of{" "}
                      {featuredProgress.lessons.length} published lessons
                      completed · {featuredProgress.percent}%
                    </p>
                    <button
                      className="light-button"
                      onClick={() => openCourse(featured.id)}
                    >
                      <Play size={18} aria-hidden="true" />
                      Open course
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
                {data.courses.length > 1 && (
                  <>
                    <h2 className="section-title">Your other courses</h2>
                    <div className="course-grid">
                      {data.courses.slice(1).map((c) => {
                        const {
                          done,
                          lessons: ls,
                          percent,
                        } = courseProgress(c);
                        return (
                          <article key={c.id} className="panel course-card">
                            <span className="badge">
                              {percent === 100
                                ? "Completed"
                                : done
                                  ? "In progress"
                                  : "Ready to begin"}
                            </span>
                            <h2>{c.title}</h2>
                            <p>{c.description}</p>
                            <progress
                              value={percent}
                              max={100}
                              aria-label={`${c.title} progress`}
                            />
                            <p className="progress-caption">
                              {done} of {ls.length} published lessons completed
                            </p>
                            <button
                              className="secondary"
                              onClick={() => openCourse(c.id)}
                            >
                              <BookOpen size={18} aria-hidden="true" />
                              Open course
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            ) : (
              <EmptyState title="No available courses">
                Your course owner must grant access before lessons become
                available. If you’ve already enrolled, contact the owner to
                check your access.
              </EmptyState>
            ))}
          {course &&
            (selected ? (
              <div className="classroom">
                <section>
                  <div className="player">
                    <LockKeyhole size={32} aria-hidden="true" />
                    <span>Recording not yet available</span>
                    <small>
                      Your course owner will let you know when this recording is
                      ready.
                    </small>
                  </div>
                  <div className="lesson-detail">
                    <span className="eyebrow">
                      LESSON{" "}
                      {lessons.findIndex((l) => l.id === selected.id) + 1} OF{" "}
                      {lessons.length}
                    </span>
                    <h2>{selected.title}</h2>
                    <button
                      disabled={
                        busy ||
                        data?.progress.some(
                          (p) => p.lesson_id === selected.id && p.completed,
                        )
                      }
                      onClick={() => void complete()}
                    >
                      <Check size={18} aria-hidden="true" />
                      {data?.progress.some(
                        (p) => p.lesson_id === selected.id && p.completed,
                      )
                        ? "Completed"
                        : "Mark lesson complete"}
                    </button>
                  </div>
                </section>
                <section className="panel curriculum">
                  <h2>Lessons</h2>
                  <p className="progress-caption">
                    {courseProgress(course).done} of {lessons.length} completed
                  </p>
                  {lessons.map((l, i) => (
                    <button
                      className="lesson"
                      key={l.id}
                      aria-current={selected.id === l.id ? "step" : undefined}
                      onClick={() => setLessonId(l.id)}
                    >
                      <span className="lesson-number">
                        {data?.progress.some(
                          (p) => p.lesson_id === l.id && p.completed,
                        ) ? (
                          <Check size={16} aria-hidden="true" />
                        ) : (
                          String(i + 1).padStart(2, "0")
                        )}
                      </span>
                      <span>
                        {l.title}
                        {data?.progress.some(
                          (p) => p.lesson_id === l.id && p.completed,
                        ) && <small>Completed</small>}
                      </span>
                    </button>
                  ))}
                </section>
              </div>
            ) : (
              <EmptyState title="Lessons are on their way">
                No published lessons yet. Check back after your course owner
                adds them.
              </EmptyState>
            ))}
        </>
      )}
    </PortalLayout>
  );
}
