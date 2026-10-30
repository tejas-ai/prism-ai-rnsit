import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  Route,
  Routes,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Code2,
  ExternalLink,
  Filter,
  Flag,
  FlaskConical,
  Github,
  Layers3,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Target,
  Trophy,
  Users,
  WandSparkles,
} from "lucide-react";
import { usePlatform } from "../context";
import { api } from "../api";
import { useServerNow } from "../useServerNow";
import { AdminPage, ProfilePage, RecruitmentPage } from "./AccountPages";
import { ProjectSubmitPage, DiscussionControls } from "./WorkflowPages";
import "../pages.css";

export type RecordData = Record<string, any>;
export const list = (value: any): any[] => (Array.isArray(value) ? value : []);
export const label = (item: RecordData) =>
  String(item.title || item.name || "Untitled");
export const readableDate = (
  value: any,
  options?: Intl.DateTimeFormatOptions,
) => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
        ...options,
      })
    : "To be announced";
};
export function External({
  href,
  children,
  className = "",
  ...props
}: {
  href?: string;
  children: React.ReactNode;
  className?: string;
  [key: string]: any;
}) {
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    >
      {children}
    </a>
  );
}
export function PageIntro({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="pp-intro">
      <div>
        <p className="eyebrow">
          <span className="pp-live-dot" /> {eyebrow}
        </p>
        <h1>
          {title}
          {!/[.!?]$/.test(title.trimEnd()) && (
            <span className="pp-title-dot">.</span>
          )}
        </h1>
        {children && <p className="pp-lede">{children}</p>}
      </div>
      {action && <div className="pp-intro-action">{action}</div>}
    </header>
  );
}
export function Empty({
  title = "Nothing here just yet",
  children,
}: {
  title?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="pp-empty">
      <Layers3 size={28} />
      <h2>{title}</h2>
      <p>
        {children || "Try another search or check back for the next update."}
      </p>
    </div>
  );
}
export function ErrorNote({ message }: { message: string }) {
  return message ? (
    <p className="pp-error" role="alert">
      {message}
    </p>
  ) : null;
}
export const messageOf = (error: any) =>
  error?.message || "Something went wrong. Please try again.";
export function PageWrap({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`container pp-page ${className}`}>{children}</div>;
}
function SearchBar({
  value,
  onChange,
  placeholder = "Search the collection",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="pp-search">
      <Search size={18} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </label>
  );
}
function FilterTabs({
  options,
  value,
  onChange,
  label: groupLabel = "Filter items",
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <div className="pp-filters" role="group" aria-label={groupLabel}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className={value === option ? "is-active" : ""}
          onClick={() => onChange(option)}
          aria-pressed={value === option}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
function Tags({ values }: { values: any }) {
  return (
    <div className="pp-tags">
      {list(values).map((value, index) => (
        <span key={index}>
          {typeof value === "object"
            ? value.name || value.title
            : String(value)}
        </span>
      ))}
    </div>
  );
}
function useSaved(key: string) {
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      return list(JSON.parse(localStorage.getItem(key) || "[]")).filter(
        (v) => typeof v === "string",
      );
    } catch {
      return [];
    }
  });
  function toggle(id: string) {
    setSaved((previous) => {
      const next = previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id];
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* Progress still works for this session. */
      }
      return next;
    });
  }
  return { saved, toggle };
}
export function Countdown({
  target,
  compact = false,
}: {
  target: any;
  compact?: boolean;
}) {
  const now = useServerNow();
  const end = new Date(target).getTime();
  if (!Number.isFinite(end))
    return <span className="muted">Schedule to be announced</span>;
  const seconds = Math.max(0, Math.floor((end - now) / 1000));
  if (!seconds)
    return <span className="pp-ended">This countdown has ended</span>;
  const units = [
    [Math.floor(seconds / 86400), "DAYS"],
    [Math.floor((seconds % 86400) / 3600), "HRS"],
    [Math.floor((seconds % 3600) / 60), "MIN"],
    [seconds % 60, "SEC"],
  ];
  return (
    <div
      className={`pp-countdown ${compact ? "pp-countdown-compact" : ""}`}
      aria-label={`Time remaining: ${units.map((unit) => unit.join(" ")).join(", ")}`}
    >
      {units.map(([value, unit]) => (
        <div key={unit}>
          <strong>{String(value).padStart(2, "0")}</strong>
          <span>{unit}</span>
        </div>
      ))}
    </div>
  );
}
function Matches({ item, query }: { item: any; query: string }) {
  return JSON.stringify(item).toLowerCase().includes(query.toLowerCase());
}
function EventsPage() {
  const { content } = usePlatform();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("All events");
  const events = list(content.events).filter(
    (item) =>
      Matches({ item, query }) &&
      (tab === "All events" ||
        String(item.status).toLowerCase() === tab.toLowerCase()),
  );
  return (
    <PageWrap>
      <PageIntro
        eyebrow="EXPERIENCES / EVENTS"
        title="Where curiosity meets action"
      >
        Workshops that click. Challenges that push you. People who get it. Your
        next breakthrough starts here.
      </PageIntro>
      <div className="pp-toolbar">
        <FilterTabs
          options={["All events", "Upcoming", "Ongoing", "Past"]}
          value={tab}
          onChange={setTab}
        />
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Find an event"
        />
      </div>
      <div className="pp-grid pp-events-grid">
        {events.map((event, index) => (
          <Link
            className={`pp-event-card pp-tone-${index % 3}`}
            key={event.id}
            to={`/events/${event.id}`}
          >
            <div className="pp-event-art">
              <span className="pp-event-category">
                {event.category || "Community event"}
              </span>
              <div className="pp-art-orbit">
                <i />
                <i />
                <i />
                <span>
                  {index % 3 === 0 ? (
                    <Code2 size={58} />
                  ) : index % 3 === 1 ? (
                    <Sparkles size={58} />
                  ) : (
                    <FlaskConical size={58} />
                  )}
                </span>
              </div>
              <span className="pp-art-index">
                PRISM / {String(index + 1).padStart(2, "0")}
              </span>
              <ArrowUpRight className="pp-art-arrow" size={23} />
            </div>
            <div className="pp-event-copy">
              <div className="pp-card-meta">
                <span>{readableDate(event.startsAt || event.date)}</span>
                <span className="badge">{event.status || "Upcoming"}</span>
              </div>
              <h2>{label(event)}</h2>
              <p>{event.description}</p>
              <div className="pp-card-footer">
                <span>
                  <MapPin size={14} />
                  {event.venue || "Venue forthcoming"}
                </span>
                <ArrowRight size={18} />
              </div>
            </div>
          </Link>
        ))}
      </div>
      {!events.length && <Empty title="No events match your search" />}
    </PageWrap>
  );
}
function EventPage() {
  const { id } = useParams();
  const { content, user, openAuth, notify, refreshUser } = usePlatform();
  const event = list(content.events).find((item) => item.id === id);
  const [pending, setPending] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setRegistered(false);
    setCancelled(false);
    if (user && id)
      api("/api/me")
        .then((data: any) => {
          if (!active) return;
          const registration = list(data.registrations).find(
            (row) => row.event_id === id || row.event?.id === id,
          );
          setRegistered(
            Boolean(registration && registration.status !== "cancelled"),
          );
          setCancelled(registration?.status === "cancelled");
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, id]);
  if (!event)
    return (
      <PageWrap>
        <Empty title="Event not found">
          This event may have moved.{" "}
          <Link to="/events">Explore all events</Link>.
        </Empty>
      </PageWrap>
    );
  const open =
    event.registrationOpen !== false &&
    (!event.registrationDeadline ||
      Date.parse(event.registrationDeadline) > Date.now()) &&
    !["past", "cancelled"].includes(event.status) &&
    Number.isFinite(Date.parse(event.startsAt)) &&
    Date.parse(event.startsAt) > Date.now();
  async function register() {
    if (!user) {
      openAuth();
      return;
    }
    setPending(true);
    setError("");
    try {
      await api(`/api/events/${id}/register`, {
        method: "POST",
        body: JSON.stringify({ name: user.name, email: user.email }),
      });
      setRegistered(true);
      await refreshUser();
      notify("You are registered. Find your event in your profile.");
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setPending(false);
    }
  }
  function addCalendar() {
    const start = new Date(event.startsAt || event.date),
      end = new Date(event.endsAt || start.getTime() + 7200000);
    if (!Number.isFinite(start.getTime())) {
      notify("The event date is still being confirmed.");
      return;
    }
    const format = (value: Date) =>
      value
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "");
    const escape = (value: any) =>
      String(value || "")
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
    const blob = new Blob(
      [
        `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//PRISM AI//Events//EN\r\nBEGIN:VEVENT\r\nUID:${escape(event.id)}@prism-ai.local\r\nDTSTAMP:${format(new Date())}\r\nDTSTART:${format(start)}\r\nDTEND:${format(end)}\r\nSUMMARY:${escape(label(event))}\r\nDESCRIPTION:${escape(event.description)}\r\nLOCATION:${escape(event.venue)}\r\nEND:VEVENT\r\nEND:VCALENDAR`,
      ],
      { type: "text/calendar;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prism-${event.id}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <PageWrap>
      <Link className="pp-back" to="/events">
        <ArrowLeft size={16} /> All events
      </Link>
      <PageIntro
        eyebrow={`EVENTS / ${event.category || "COMMUNITY"}`}
        title={label(event)}
      >
        {event.description}
      </PageIntro>
      <div className="pp-detail-layout">
        <div className="pp-detail-main">
          <div className="pp-feature-art pp-feature-art-event">
            <div className="pp-art-orbit">
              <i />
              <i />
              <i />
              <span>
                <Code2 size={80} />
              </span>
            </div>
            <span>EXPLORE. INNOVATE. IMPACT.</span>
          </div>
          <section className="pp-detail-section">
            <h2>The experience</h2>
            <p>{event.details || event.description}</p>
            {list(event.tags).length > 0 && <Tags values={event.tags} />}
          </section>
          <section className="pp-detail-section">
            <h2>The agenda</h2>
            {list(event.schedule).length ? (
              <div className="pp-agenda">
                {event.schedule.map((slot: any, index: number) => (
                  <div key={index}>
                    <time>{slot.time}</time>
                    <div>
                      <h3>{slot.title || slot.name}</h3>
                      {slot.description && <p>{slot.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">
                The detailed schedule will appear here once confirmed.
              </p>
            )}
          </section>
          <section className="pp-detail-section">
            <h2>Meet your speakers</h2>
            {list(event.speakers).length ? (
              <div className="pp-mini-grid">
                {event.speakers.map((person: any, index: number) => (
                  <div className="pp-person" key={index}>
                    <div className="pp-avatar">
                      {String(person.name || "P").slice(0, 1)}
                    </div>
                    <div>
                      <h3>
                        {person.name || "Speaker announcement coming soon"}
                      </h3>
                      <p>{person.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">Speaker announcements are on the way.</p>
            )}
          </section>
          {(event.results || list(event.winners).length > 0) && (
            <section className="pp-detail-section">
              <h2>Results & winners</h2>
              <p>{typeof event.results === "string" ? event.results : ""}</p>
              <Tags values={event.winners} />
            </section>
          )}
          <section className="pp-detail-section">
            <h2>After the event</h2>
            <p className="muted">
              Published results and event photographs will appear here. Eligible
              certificates are available from your student profile after an
              administrator issues them.
            </p>
            <Link className="pp-text-link" to="/profile">
              Open your profile <ArrowUpRight size={15} />
            </Link>
          </section>
        </div>
        <aside className="pp-sticky-card">
          <span className="badge">{event.status || "Upcoming"}</span>
          <h2>Make room for a breakthrough.</h2>
          <dl className="pp-facts">
            <div>
              <dt>Date</dt>
              <dd>
                {readableDate(event.startsAt || event.date, {
                  timeZone: event.timezone || "Asia/Kolkata",
                })}
              </dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>
                {event.startsAt
                  ? new Date(event.startsAt).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: event.timezone || "Asia/Kolkata",
                    })
                  : "To be announced"}{" "}
                <small>{event.timezone || "Asia/Kolkata"}</small>
              </dd>
            </div>
            <div>
              <dt>Venue</dt>
              <dd>{event.venue || "To be announced"}</dd>
            </div>
            <div>
              <dt>Capacity</dt>
              <dd>
                {event.capacity
                  ? `${event.capacity} participants`
                  : "To be announced"}
              </dd>
            </div>
          </dl>
          {event.registrationDeadline && (
            <p className="pp-fineprint">
              Registration closes{" "}
              {readableDate(event.registrationDeadline, {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: event.timezone || "Asia/Kolkata",
              })}{" "}
              ({event.timezone || "Asia/Kolkata"}).
            </p>
          )}
          {open && <Countdown compact target={event.startsAt || event.date} />}
          <button
            className="button button-primary pp-full"
            disabled={pending || registered || cancelled || !open}
            onClick={register}
          >
            {cancelled ? (
              "Registration cancelled"
            ) : registered ? (
              <>
                <Check size={17} /> You’re registered
              </>
            ) : pending ? (
              "Registering…"
            ) : open ? (
              <>
                Register for event <ArrowUpRight size={17} />
              </>
            ) : (
              "Registration closed"
            )}
          </button>
          <button
            className="button button-secondary pp-full"
            onClick={addCalendar}
          >
            <Plus size={16} /> Add to calendar
          </button>
          <ErrorNote message={error} />
          <p className="pp-fineprint">
            {event.demo
              ? "Demonstration event. Registration is saved in this local platform."
              : "Registration uses the name and email on your account."}
          </p>
        </aside>
      </div>
    </PageWrap>
  );
}
function ProjectsPage() {
  const { content } = usePlatform();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All projects");
  const projects = list(content.projects);
  const categories = [
    "All projects",
    ...new Set(projects.map((item) => String(item.category || "AI"))),
  ] as string[];
  const visible = projects.filter(
    (item) =>
      Matches({ item, query }) &&
      (category === "All projects" || item.category === category),
  );
  return (
    <PageWrap>
      <PageIntro
        eyebrow="THE BUILD LAB / PROJECTS"
        title="Less hypothetical. More built."
        action={
          <Link className="button button-secondary" to="/projects/submit">
            Share your project <Plus size={17} />
          </Link>
        }
      >
        Student ideas, brought into the real world. Explore the experiments,
        tools, and research taking shape at PRISM AI.
      </PageIntro>
      <div className="pp-toolbar">
        <FilterTabs
          options={categories}
          value={category}
          onChange={setCategory}
        />
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search projects or technologies"
        />
      </div>
      <div className="pp-grid pp-projects-grid">
        {visible.map((project, index) => (
          <Link
            to={`/projects/${project.id}`}
            className={`pp-project-card pp-tone-${index % 3}`}
            key={project.id}
          >
            <div className="pp-project-visual">
              <div className="pp-terminal">
                <div>
                  <i />
                  <i />
                  <i />
                  <span>
                    prism / build-{String(index + 1).padStart(3, "0")}
                  </span>
                </div>
                <p>
                  <span>const</span> possibility = <span>await</span>
                </p>
                <p className="pp-code-indent">
                  intelligence.
                  <b>{["understand", "imagine", "connect"][index % 3]}</b>({"{"}
                </p>
                <p className="pp-code-indent">
                  &nbsp;&nbsp;human: <em>true</em>,
                </p>
                <p className="pp-code-indent">
                  &nbsp;&nbsp;limits: <em>null</em>
                </p>
                <p className="pp-code-indent">{"}"});</p>
              </div>
              <span className="pp-project-category">
                {project.category || "Artificial intelligence"}
              </span>
              <ArrowUpRight className="pp-art-arrow" size={22} />
            </div>
            <div className="pp-project-copy">
              <h2>{label(project)}</h2>
              <p>{project.description}</p>
              <Tags values={project.technologies || project.tags} />
              <span className="pp-text-link">
                Explore the project <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
      {!visible.length && <Empty title="No projects match that search" />}
    </PageWrap>
  );
}
function ProjectPage() {
  const { id } = useParams();
  const { content } = usePlatform();
  const project = list(content.projects).find((item) => item.id === id);
  if (!project)
    return (
      <PageWrap>
        <Empty title="Project not found">
          <Link to="/projects">Explore the project lab</Link>.
        </Empty>
      </PageWrap>
    );
  return (
    <PageWrap>
      <Link to="/projects" className="pp-back">
        <ArrowLeft size={16} /> The project lab
      </Link>
      <PageIntro
        eyebrow={`PROJECTS / ${project.category || "AI"}`}
        title={label(project)}
      >
        {project.description}
      </PageIntro>
      <div className="pp-detail-layout">
        <div className="pp-detail-main">
          <div className="pp-feature-art">
            <div className="pp-project-lattice">
              <Code2 size={80} />
            </div>
            <span>BUILT WITH CURIOSITY.</span>
          </div>
          {[
            ["01", "The problem", project.problem || project.problemStatement],
            ["02", "Our approach", project.solution],
            ["03", "What comes next", project.futureScope],
          ].map(([number, title, text]) => (
            <section className="pp-detail-section" key={number}>
              <p className="eyebrow">
                {number} / {title}
              </p>
              <h2>{title}</h2>
              <p>{text || "The project team will share more details here."}</p>
            </section>
          ))}
          {list(project.screenshots).length > 0 && (
            <section className="pp-detail-section">
              <h2>Inside the project</h2>
              <div className="pp-mini-grid">
                {project.screenshots
                  .filter((src: string) => /^https?:\/\/|^\//.test(src))
                  .map((src: string, index: number) => (
                    <img
                      className="pp-project-screen"
                      key={src}
                      src={src}
                      loading="lazy"
                      alt={`${label(project)} screenshot ${index + 1}`}
                    />
                  ))}
              </div>
            </section>
          )}
        </div>
        <aside className="pp-sticky-card">
          <p className="eyebrow">THE BUILD SHEET</p>
          <h2>Ideas into impact.</h2>
          <h3>Technology stack</h3>
          <Tags values={project.technologies || project.tags} />
          <h3>The team</h3>
          {list(project.team).length ? (
            <div className="pp-team-list">
              {project.team.map((member: any, index: number) => (
                <p key={index}>
                  <span className="pp-small-avatar">
                    {String(
                      typeof member === "string" ? member : member.name || "P",
                    ).slice(0, 1)}
                  </span>
                  {typeof member === "string"
                    ? member
                    : member.name || member.role}
                </p>
              ))}
            </div>
          ) : (
            <p className="muted">Team details forthcoming.</p>
          )}
          <div className="pp-button-stack">
            <External href={project.github} className="button button-secondary">
              <Github size={17} /> View repository <ArrowUpRight size={16} />
            </External>
            <External
              href={project.demoUrl || project.demo}
              className="button button-primary"
            >
              Explore the demo <ArrowUpRight size={17} />
            </External>
            <External
              href={project.researchUrl || project.researchPaper}
              className="button button-secondary"
            >
              Read the research <ArrowUpRight size={17} />
            </External>
          </div>
          <div className="pp-disclosure">
            <h3>Research & intellectual property</h3>
            <p>
              {project.patent ||
                "No patent information has been published for this project."}
            </p>
            {!project.github && !project.demoUrl && (
              <p>
                Public repository and demo links will be added when available.
              </p>
            )}
          </div>
        </aside>
      </div>
    </PageWrap>
  );
}
function LearnPage() {
  const { content } = usePlatform();
  const [query, setQuery] = useState("");
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "Everything";
  const setCategory = (value: string) =>
    setParams(value === "Everything" ? {} : { category: value });
  const { saved, toggle } = useSaved("prism-saved-resources");
  const [savedOnly, setSavedOnly] = useState(false);
  const [level, setLevel] = useState("All levels");
  const [type, setType] = useState("All types");
  const resources = list(content.resources);
  const categories = [
    "Everything",
    ...new Set(resources.map((item) => String(item.category || "Foundations"))),
  ] as string[];
  const visible = resources.filter(
    (item) =>
      Matches({ item, query }) &&
      (category === "Everything" || category === item.category) &&
      (level === "All levels" || level === item.level) &&
      (type === "All types" || type === item.type) &&
      (!savedOnly || saved.includes(item.id)),
  );
  return (
    <PageWrap>
      <PageIntro
        eyebrow="THE KNOWLEDGE HUB"
        title="Your curiosity. A clear direction."
        action={
          <Link className="button button-secondary" to="/roadmaps">
            Explore career roadmaps <ArrowUpRight size={17} />
          </Link>
        }
      >
        From your first line of Python to your first AI agent. A thoughtful
        collection of resources to turn “where do I start?” into “look what I
        built.”
      </PageIntro>
      <div className="pp-learning-banner">
        <div className="pp-learning-icon">
          <BookOpen size={32} />
        </div>
        <div>
          <p className="eyebrow">START WITH A PATH</p>
          <h2>Big ambitions. Small, consistent steps.</h2>
          <p>
            Choose a career roadmap, follow the foundations, and build something
            along the way.
          </p>
        </div>
        <Link
          to="/roadmaps"
          className="pp-round-link"
          aria-label="Explore learning roadmaps"
        >
          <ArrowUpRight size={25} />
        </Link>
      </div>
      <div className="pp-toolbar">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search topics, tools, or resources"
        />
        <label className="field workflow-filter">
          Difficulty
          <select
            value={level}
            onChange={(event) => setLevel(event.target.value)}
          >
            {[
              "All levels",
              ...new Set(resources.map((item) => item.level).filter(Boolean)),
            ].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="field workflow-filter">
          Resource type
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            {[
              "All types",
              ...new Set(resources.map((item) => item.type).filter(Boolean)),
            ].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <button
          className={`pp-saved-button ${savedOnly ? "is-active" : ""}`}
          onClick={() => setSavedOnly(!savedOnly)}
          aria-pressed={savedOnly}
        >
          <BookOpen size={16} /> Saved ({saved.length})
        </button>
      </div>
      <FilterTabs
        options={categories}
        value={category}
        onChange={setCategory}
      />
      <div className="pp-grid pp-resource-grid">
        {visible.map((resource) => (
          <article className="pp-resource-card" key={resource.id}>
            <div className="pp-card-meta">
              <span className="pp-resource-icon">
                <BookOpen size={20} />
              </span>
              <span className="badge">{resource.level || "All levels"}</span>
            </div>
            <p className="eyebrow">
              {resource.category} / {resource.type || "RESOURCE"}
            </p>
            <h2>{label(resource)}</h2>
            <p>{resource.description}</p>
            <div className="pp-card-footer">
              <External href={resource.url} className="pp-text-link">
                Open resource <ArrowUpRight size={16} />
              </External>
              <button
                className={`pp-icon-button ${saved.includes(resource.id) ? "is-active" : ""}`}
                aria-pressed={saved.includes(resource.id)}
                aria-label={`${saved.includes(resource.id) ? "Unsave" : "Save"} ${label(resource)}`}
                onClick={() => toggle(resource.id)}
              >
                {saved.includes(resource.id) ? (
                  <Check size={17} />
                ) : (
                  <Plus size={17} />
                )}
              </button>
            </div>
          </article>
        ))}
      </div>
      {!visible.length && (
        <Empty
          title={
            savedOnly
              ? "Your reading list starts here"
              : "No matching resources"
          }
        >
          {savedOnly
            ? "Tap the plus on any resource to save it in this browser."
            : "Try a broader topic or choose a different category."}
        </Empty>
      )}
      <p className="pp-fineprint">
        Saved resources are stored on this browser. External resources open in a
        new tab.
      </p>
    </PageWrap>
  );
}
const roadmaps = [
  {
    id: "ai-engineer",
    title: "AI Engineer",
    subtitle: "Build intelligence into real products.",
    icon: Code2,
    steps: [
      "Python, Git & software fundamentals",
      "Data handling with NumPy & pandas",
      "Machine learning & model evaluation",
      "Deep learning fundamentals",
      "Model APIs, retrieval & application design",
      "Deploy, monitor & document a capstone",
    ],
  },
  {
    id: "ml-engineer",
    title: "ML Engineer",
    subtitle: "Take models from experiment to production.",
    icon: Layers3,
    steps: [
      "Python & linear algebra",
      "Statistics, data cleaning & exploration",
      "Classical ML & validation",
      "Feature engineering & pipelines",
      "Model serving & experiment tracking",
      "Production ML project with monitoring",
    ],
  },
  {
    id: "data-scientist",
    title: "Data Scientist",
    subtitle: "Turn data into useful decisions.",
    icon: Target,
    steps: [
      "Python, SQL & statistics",
      "Exploratory data analysis",
      "Visualization & storytelling",
      "Hypothesis testing & experimentation",
      "Predictive modeling & evaluation",
      "End-to-end analysis with reproducible findings",
    ],
  },
  {
    id: "genai-engineer",
    title: "GenAI Engineer",
    subtitle: "Build with language, images, and possibility.",
    icon: Sparkles,
    steps: [
      "Python & API fundamentals",
      "Neural networks & transformers",
      "Prompt design & structured outputs",
      "Embeddings, vector search & RAG",
      "Agents, tool use & evaluation",
      "Deploy a grounded generative AI application",
    ],
  },
  {
    id: "computer-vision",
    title: "Computer Vision Engineer",
    subtitle: "Help machines understand what they see.",
    icon: Search,
    steps: [
      "Python, linear algebra & image basics",
      "Image processing & OpenCV",
      "Neural networks & convolution",
      "Classification, detection & segmentation",
      "Vision transformers & multimodal models",
      "Evaluate and deploy a vision project",
    ],
  },
  {
    id: "nlp-engineer",
    title: "NLP Engineer",
    subtitle: "Make human language machine-readable.",
    icon: MessageSquare,
    steps: [
      "Python & text processing",
      "Linguistics, tokenization & embeddings",
      "Sequence models & attention",
      "Transformer models & fine-tuning",
      "Retrieval, multilingual NLP & evaluation",
      "Build a reproducible NLP application",
    ],
  },
  {
    id: "ai-researcher",
    title: "AI Researcher",
    subtitle: "Ask better questions. Find new answers.",
    icon: FlaskConical,
    steps: [
      "Calculus, linear algebra & probability",
      "Core ML theory & research methods",
      "Read and reproduce a paper",
      "Design controlled experiments",
      "Investigate a focused research question",
      "Write findings, code & limitations clearly",
    ],
  },
  {
    id: "mlops-engineer",
    title: "MLOps Engineer",
    subtitle: "Make reliable AI a repeatable process.",
    icon: Github,
    steps: [
      "Python, Linux, Git & networking",
      "Containers, cloud & CI/CD",
      "Data validation & model versioning",
      "Training pipelines & orchestration",
      "Serving, observability & drift detection",
      "Build an automated model delivery pipeline",
    ],
  },
];
function RoadmapsPage() {
  const [selected, setSelected] = useState(roadmaps[0].id);
  const current = roadmaps.find((item) => item.id === selected)!;
  const { saved, toggle } = useSaved("prism-roadmap-progress");
  const completed = current.steps.filter((_, index) =>
    saved.includes(`${current.id}-${index}`),
  ).length;
  return (
    <PageWrap>
      <PageIntro
        eyebrow="LEARNING / CAREER ROADMAPS"
        title="Find your next version"
      >
        Eight directions. One starting point: curiosity. Choose a path and make
        progress at your own pace.
      </PageIntro>
      <div className="pp-roadmap-layout">
        <div
          className="pp-roadmap-nav"
          role="group"
          aria-label="Choose a career roadmap"
        >
          {roadmaps.map((roadmap) => {
            const Icon = roadmap.icon;
            return (
              <button
                key={roadmap.id}
                className={selected === roadmap.id ? "is-active" : ""}
                onClick={() => setSelected(roadmap.id)}
                aria-pressed={selected === roadmap.id}
              >
                <Icon size={18} />
                <span>{roadmap.title}</span>
                <ChevronRight size={16} />
              </button>
            );
          })}
        </div>
        <section className="pp-roadmap-panel">
          <div className="pp-card-meta">
            <p className="eyebrow">YOUR LEARNING JOURNEY</p>
            <span className="badge">
              {completed} / {current.steps.length} complete
            </span>
          </div>
          <h2>{current.title}</h2>
          <p className="pp-lede">{current.subtitle}</p>
          <div
            className="pp-progress"
            role="progressbar"
            aria-valuenow={completed}
            aria-valuemin={0}
            aria-valuemax={current.steps.length}
            aria-label={`${current.title} progress`}
          >
            <span
              style={{ width: `${(completed / current.steps.length) * 100}%` }}
            />
          </div>
          <ol className="pp-roadmap-steps">
            {current.steps.map((step, index) => {
              const done = saved.includes(`${current.id}-${index}`);
              return (
                <li
                  key={`${current.id}-${index}`}
                  className={done ? "is-complete" : ""}
                >
                  <button
                    onClick={() => toggle(`${current.id}-${index}`)}
                    aria-pressed={done}
                    aria-label={`Stage ${String(index + 1).padStart(2, "0")} — ${done ? "Mark incomplete" : "Complete"}: ${step}`}
                  >
                    {done ? (
                      <Check size={19} />
                    ) : (
                      String(index + 1).padStart(2, "0")
                    )}
                  </button>
                  <div>
                    <span>STAGE {String(index + 1).padStart(2, "0")}</span>
                    <h3>{step}</h3>
                    <p>
                      {index === current.steps.length - 1
                        ? "Apply what you learned. Share a working project, your approach, and what you would improve."
                        : "Learn the fundamentals, practice with a small exercise, then explain the idea in your own words."}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <Link className="button button-primary" to="/learn">
            Find learning resources <ArrowUpRight size={17} />
          </Link>
          <p className="pp-fineprint">
            A suggested learning sequence, not a certification or employment
            guarantee. Progress is saved in this browser.
          </p>
        </section>
      </div>
    </PageWrap>
  );
}
function ToolsPage() {
  const { content } = usePlatform();
  const tools = list(content.tools);
  const [index, setIndex] = useState(0);
  const selected = tools[index];
  return (
    <PageWrap>
      <PageIntro
        eyebrow="AI TOOL OF THE WEEK"
        title="A new tool. A new possibility."
      >
        A closer look at the tools changing how we think, build, and create.
        Less scrolling. More experimenting.
      </PageIntro>
      {selected ? (
        <>
          <div className="pp-tool-feature">
            <div className="pp-tool-visual">
              <div className="pp-tool-spark">
                <WandSparkles size={66} />
              </div>
              <span>THE TOOLBOX / {String(index + 1).padStart(2, "0")}</span>
            </div>
            <div className="pp-tool-copy">
              <p className="eyebrow">
                {index === 0 ? "FEATURED SPOTLIGHT" : "FROM THE ARCHIVE"}{" "}
                {selected.week ? ` / ${selected.week}` : ""}
              </p>
              <h2>{label(selected)}</h2>
              <p>{selected.description}</p>
              <Tags values={selected.useCases || selected.tags} />
              <External className="button button-primary" href={selected.url}>
                Explore {label(selected)} <ArrowUpRight size={17} />
              </External>
            </div>
          </div>
          <div className="pp-two-col">
            <section className="pp-detail-section">
              <h2>From zero to your first result.</h2>
              <ol className="pp-numbered-list">
                {list(selected.howTo || selected.steps).map(
                  (step, itemIndex) => (
                    <li key={itemIndex}>
                      <span>{String(itemIndex + 1).padStart(2, "0")}</span>
                      <p>
                        {typeof step === "object"
                          ? step.title || step.description
                          : step}
                      </p>
                    </li>
                  ),
                )}
              </ol>
              {!list(selected.howTo || selected.steps).length && (
                <p className="muted">
                  Follow the official documentation to get started.
                </p>
              )}
              <External
                href={
                  selected.tutorial ||
                  selected.tutorialUrl ||
                  selected.documentation
                }
                className="pp-text-link"
              >
                Read the tutorial <ArrowUpRight size={16} />
              </External>
            </section>
            <section className="pp-detail-section">
              <p className="eyebrow">TRY THIS</p>
              <h2>One idea to get you started.</h2>
              <div className="pp-example">
                {selected.example ||
                  "Choose a small task from your current project. Try the tool, compare the result with your usual approach, and record what you learned."}
              </div>
              <p className="pp-fineprint">
                Check the provider’s current access, pricing, and data policies
                before using it with personal or project data.
              </p>
            </section>
          </div>
          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <p className="eyebrow">PREVIOUS DISCOVERIES</p>
                <h2>The ever-growing toolbox.</h2>
              </div>
              <span className="muted">{tools.length} spotlights</span>
            </div>
            <div className="pp-grid pp-resource-grid">
              {tools.map((tool, toolIndex) => (
                <button
                  className={`pp-archive-card ${index === toolIndex ? "is-active" : ""}`}
                  onClick={() => {
                    setIndex(toolIndex);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-pressed={index === toolIndex}
                  key={tool.id}
                >
                  <WandSparkles size={22} />
                  <span className="eyebrow">{tool.category || "AI TOOL"}</span>
                  <h3>{label(tool)}</h3>
                  <p>{tool.description}</p>
                  <span className="pp-text-link">
                    Read spotlight <ArrowUpRight size={16} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <Empty title="Your next discovery is coming">
          New tool spotlights will appear here.
        </Empty>
      )}
    </PageWrap>
  );
}
function PromptversePage() {
  const { content, user, openAuth, openSignIn, notify, refreshUser } = usePlatform();
  const missions = list(content.missions);
  const [selectedId, setSelectedId] = useState("");
  const current =
    missions.find((mission) => mission.id === selectedId) ||
    missions.find((mission) => mission.status === "active") ||
    missions[0];
  const [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [submissions, setSubmissions] = useState<RecordData[]>([]),
    [checkingSubmission, setCheckingSubmission] = useState(Boolean(user));
  const [enrollments, setEnrollments] = useState<RecordData[]>([]);
  const joined = enrollments.some(
    (item) => item.user_id === user?.id && item.mission_id === current?.id,
  );
  async function join() {
    if (!user) {
      openSignIn();
      return;
    }
    setPending(true);
    setError("");
    try {
      const result = await api(`/api/missions/${current.id}/join`, {
        method: "POST",
        body: "{}",
      });
      setEnrollments((previous) => [...previous, result.enrollment]);
      notify(
        "You have joined this mission. Review the brief before submitting.",
      );
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setPending(false);
    }
  }
  const submission = submissions.find(
    (item) =>
      item.user_id === user?.id &&
      (item.mission_id === current?.id || item.mission?.id === current?.id),
  );
  useEffect(() => {
    let active = true;
    setSubmissions([]);
    setEnrollments([]);
    setCheckingSubmission(Boolean(user));
    if (user)
      api("/api/me")
        .then((data) => {
          if (active) {
            setSubmissions(list(data.submissions));
            setEnrollments(list(data.missionEnrollments));
          }
        })
        .catch((error) => {
          if (active) setError(messageOf(error));
        })
        .finally(() => {
          if (active) setCheckingSubmission(false);
        });
    return () => {
      active = false;
    };
  }, [user?.id]);
  useEffect(() => {
    setError("");
  }, [current?.id]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      openAuth();
      return;
    }
    if (!current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setError("");
    try {
      const result = await api(`/api/missions/${current.id}/submit`, {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(data)),
      });
      setSubmissions((previous) => [...previous, result.submission]);
      form.reset();
      await refreshUser();
      notify("Mission submitted. Your work is ready for review.");
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setPending(false);
    }
  }
  const closed =
    current &&
    (current.status !== "active" ||
      !Number.isFinite(Date.parse(current.deadline)) ||
      Date.parse(current.deadline) <= Date.now());
  return (
    <PageWrap>
      <PageIntro
        eyebrow="PROMPTVERSE / THE CHALLENGE ARENA"
        title="One mission. Infinite approaches."
        action={
          <Link to="/leaderboard" className="button button-secondary">
            View leaderboard <Trophy size={17} />
          </Link>
        }
      >
        A playground for human imagination and artificial intelligence. Take the
        brief. Push the idea. Show us what’s possible.
      </PageIntro>
      {current ? (
        <>
          <section className="pp-mission-hero">
            <div className="pp-mission-copy">
              <p className="eyebrow">
                <span className="pp-live-dot" />{" "}
                {closed ? "ARCHIVED MISSION" : "CURRENT MISSION"} /{" "}
                {String(missions.indexOf(current) + 1).padStart(3, "0")}
              </p>
              <h2>{label(current)}</h2>
              <p>{current.description}</p>
              <div className="pp-mission-meta">
                <span>
                  <Trophy size={17} /> Up to {current.maxPoints ?? 250} XP
                </span>
                <span>
                  <Clock3 size={17} /> {readableDate(current.deadline)}
                </span>
              </div>
            </div>
            <div className="pp-mission-clock">
              <div className="pp-mission-orb">
                <Sparkles size={48} />
              </div>
              <p className="eyebrow">
                {closed ? "MISSION ENDED" : "YOUR WINDOW TO MAKE AN IMPACT"}
              </p>
              <Countdown target={current.deadline} />
            </div>
          </section>
          <div className="pp-detail-layout">
            <div className="pp-detail-main">
              <section className="pp-detail-section">
                <p className="eyebrow">THE BRIEF</p>
                <h2>Here’s your mission.</h2>
                <ol className="pp-numbered-list">
                  {list(current.instructions).map((step, index) => (
                    <li key={index}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <p>
                        {typeof step === "string"
                          ? step
                          : step.title || step.description}
                      </p>
                    </li>
                  ))}
                </ol>
                <h3>Your toolkit</h3>
                <Tags values={current.allowedTools} />
                <p className="pp-fineprint">
                  Credit the tools and resources you use. Submit your own work
                  and explain your process.
                </p>
              </section>
              <section className="pp-detail-section">
                <h2>The next level is earned.</h2>
                <div className="pp-ranks">
                  {list(content.gamification?.levels).map((level, index) => (
                    <div key={level.name}>
                      <span className={`pp-rank-icon pp-tone-${index % 3}`}>
                        <Flag size={20} />
                      </span>
                      <span>0{index + 1}</span>
                      <h3>
                        {level.name}
                        <small className="workflow-threshold">
                          {level.threshold} XP
                        </small>
                      </h3>
                    </div>
                  ))}
                </div>
                <p className="pp-fineprint">
                  XP is awarded after review. Your earned points and badges
                  appear on your profile and the leaderboard.
                </p>
              </section>
            </div>
            <aside className="pp-sticky-card">
              <p className="eyebrow">YOUR NEXT MOVE</p>
              <h2>Ship your idea.</h2>
              {checkingSubmission ? (
                <p className="muted" role="status">
                  Checking your mission progress…
                </p>
              ) : submission ? (
                <div className="pp-success">
                  <CheckCircle2 size={36} />
                  <h3>Mission received.</h3>
                  <p>
                    {submission.status === "pending"
                      ? "Your submission is awaiting review."
                      : `Your submission is ${submission.status}.`}{" "}
                    Track it from your profile.
                  </p>
                  <Link className="button button-secondary" to="/profile">
                    View submission <ArrowUpRight size={16} />
                  </Link>
                </div>
              ) : closed ? (
                <p className="muted">
                  This mission is closed. Explore its brief or choose another
                  mission below.
                </p>
              ) : !joined ? (
                <div className="pp-form">
                  <p>
                    Join this mission to save your place. Read the instructions
                    and allowed tools, then share your solution before the
                    deadline.
                  </p>
                  <ErrorNote message={error} />
                  <button
                    className="button button-primary pp-full"
                    disabled={pending}
                    onClick={join}
                  >
                    {pending
                      ? "Joining…"
                      : user
                        ? "Join this mission"
                        : "Sign in to join"}
                  </button>
                  <p className="pp-fineprint">
                    Joining does not award XP. Points follow a verified review.
                  </p>
                </div>
              ) : (
                <form key={current.id} onSubmit={submit} className="pp-form">
                  <label className="field">
                    Project title
                    <input
                      className="input"
                      name="title"
                      required
                      minLength={3}
                      maxLength={120}
                      placeholder="Give your idea a name"
                    />
                  </label>
                  <label className="field">
                    Project or document link
                    <input
                      className="input"
                      name="url"
                      type="url"
                      required
                      placeholder="https://…"
                    />
                  </label>
                  <label className="field">
                    Your approach
                    <textarea
                      className="input"
                      name="description"
                      required
                      minLength={20}
                      maxLength={5000}
                      rows={5}
                      placeholder="What did you build? Which tools did you use? What did you learn?"
                    />
                  </label>
                  <ErrorNote message={error} />
                  <button
                    className="button button-primary pp-full"
                    disabled={pending}
                  >
                    {pending ? (
                      "Submitting…"
                    ) : user ? (
                      <>
                        Submit your mission <ArrowUpRight size={17} />
                      </>
                    ) : (
                      "Sign in to submit"
                    )}
                  </button>
                  <p className="pp-fineprint">
                    Make sure reviewers can access your link. Avoid sharing
                    private credentials or personal data.
                  </p>
                </form>
              )}
            </aside>
          </div>
          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <p className="eyebrow">MORE MISSIONS</p>
                <h2>Keep your curiosity moving.</h2>
              </div>
            </div>
            <div className="pp-grid pp-resource-grid">
              {missions.map((mission) => (
                <button
                  key={mission.id}
                  className={`pp-archive-card ${current.id === mission.id ? "is-active" : ""}`}
                  onClick={() => {
                    setSelectedId(mission.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-pressed={current.id === mission.id}
                >
                  <span className="badge">{mission.status}</span>
                  <h3>{label(mission)}</h3>
                  <p>{mission.description}</p>
                  <span className="pp-text-link">
                    Explore mission <ArrowUpRight size={16} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <Empty title="The next mission is taking shape">
          Check announcements for the next PromptVerse challenge.
        </Empty>
      )}
    </PageWrap>
  );
}
function LeaderboardPage() {
  const [category, setCategory] = useState("All contributions");
  const [categories, setCategories] = useState<string[]>([]);
  const [members, setMembers] = useState<RecordData[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [query, setQuery] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(
      `/api/leaderboard${category === "All contributions" ? "" : `?category=${encodeURIComponent(category)}`}`,
    )
      .then((data: any) => {
        if (active) {
          setMembers(list(data.members));
          setCategories(data.categories || []);
        }
      })
      .catch((error) => {
        if (active) setError(messageOf(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category]);
  return (
    <PageWrap>
      <PageIntro
        eyebrow="THE PEOPLE MOVING US FORWARD"
        title="Curiosity has its rewards"
      >
        Every project, contribution, and challenge is a step forward. Meet the
        people turning participation into impact.
      </PageIntro>
      <div className="pp-leaderboard-summary">
        <div>
          <Trophy size={30} />
          <h2>Build. Contribute. Level up.</h2>
          <p>
            Earn reviewed contribution points through PromptVerse, projects,
            competitions, workshops, research, open source, and community
            participation.
          </p>
        </div>
        <Link to="/promptverse" className="button button-primary">
          Take on a mission <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="pp-toolbar">
        <label className="field workflow-filter">
          Contribution category
          <select
            aria-label="Contribution category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {["All contributions", ...categories].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Find a contributor"
        />
      </div>
      <ErrorNote message={error} />
      {loading ? (
        <p className="pp-loading" role="status">
          Loading contributors…
        </p>
      ) : members.length ? (
        <div className="pp-table-wrap">
          <table className="pp-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Contributor</th>
                <th>Level</th>
                <th className="pp-align-right">Contribution XP</th>
              </tr>
            </thead>
            <tbody>
              {members
                .filter((member) => Matches({ item: member, query }))
                .map((member) => {
                  const rank = members.indexOf(member) + 1;
                  return (
                    <tr key={member.id}>
                      <td>
                        <span
                          className={`pp-rank-number ${rank <= 3 ? "pp-top-rank" : ""}`}
                        >
                          {rank <= 3 ? <Trophy size={16} /> : "#"}
                          {rank}
                        </span>
                      </td>
                      <td>
                        <div className="pp-person">
                          <span className="pp-avatar">
                            {String(member.name || "P").slice(0, 1)}
                          </span>
                          <div>
                            <strong>{member.name}</strong>
                            <small>
                              {member.branch || "PRISM AI community"}
                              {member.year ? ` · Year ${member.year}` : ""}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge">
                          {member.level || member.rank || "Prompt Pioneer"}
                        </span>
                      </td>
                      <td className="pp-align-right pp-xp">
                        {Number(
                          member.points ?? member.xp ?? 0,
                        ).toLocaleString()}{" "}
                        <small>XP</small>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {query &&
            !members.some((member) => Matches({ item: member, query })) && (
              <Empty title="No matching contributors" />
            )}
        </div>
      ) : (
        !error && (
          <Empty title="The next name here could be yours">
            Create an account, take on a mission, and earn your first reviewed
            points.
          </Empty>
        )
      )}
      <p className="pp-fineprint">
        Rankings use awarded contribution points. Registering for an event or
        creating an account does not automatically award XP. Only students who
        enable public visibility in their profile appear here. Category filters
        count verified awards and corrections in that category.
      </p>
    </PageWrap>
  );
}
function CommunityPage() {
  const { user, openAuth, notify } = usePlatform();
  const [posts, setPosts] = useState<RecordData[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("All discussions"),
    [compose, setCompose] = useState(false),
    [busy, setBusy] = useState(false),
    [expanded, setExpanded] = useState<string | null>(null);
  const categories = [
    "All discussions",
    "Questions",
    "Collaboration",
    "Resources",
    "Showcase",
  ];
  async function reload() {
    const data = await api<any>("/api/community");
    setPosts(list(data.posts));
  }
  useEffect(() => {
    reload()
      .catch((error) => setError(messageOf(error)))
      .finally(() => setLoading(false));
  }, []);
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      openAuth();
      return;
    }
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api("/api/community", {
        method: "POST",
        body: JSON.stringify(data),
      });
      await reload();
      setCompose(false);
      notify("Your discussion is live.");
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }
  async function reply(event: React.FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (!user) {
      openAuth();
      return;
    }
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      await api(`/api/community/${id}/reply`, {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      form.reset();
      await reload();
      notify("Reply added.");
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }
  const visible = posts.filter(
    (post) =>
      Matches({ item: post, query }) &&
      (category === "All discussions" ||
        String(post.category).toLowerCase() === category.toLowerCase()),
  );
  return (
    <PageWrap>
      <PageIntro
        eyebrow="THE COMMUNITY / BETTER TOGETHER"
        title="Find your kind of curious."
        action={
          <button
            className="button button-primary"
            onClick={() => (user ? setCompose(!compose) : openAuth())}
          >
            <Plus size={17} /> Start a discussion
          </button>
        }
      >
        Ask the question. Share the discovery. Find the teammate. Good ideas get
        better when they’re shared.
      </PageIntro>
      {compose && (
        <section className="pp-compose">
          <div className="pp-section-heading">
            <h2>Start something.</h2>
            <button
              className="pp-icon-button"
              onClick={() => setCompose(false)}
              aria-label="Close discussion form"
            >
              ×
            </button>
          </div>
          <form className="pp-form" onSubmit={create}>
            <div className="pp-form-row">
              <label className="field">
                Title
                <input
                  name="title"
                  className="input"
                  required
                  minLength={5}
                  maxLength={160}
                  placeholder="What’s on your mind?"
                />
              </label>
              <label className="field">
                Category
                <select className="input" name="category">
                  {categories.slice(1).map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              Your message
              <textarea
                className="input"
                name="body"
                required
                minLength={10}
                maxLength={5000}
                rows={5}
                placeholder="Add context, a question, or what you’re hoping to build."
              />
            </label>
            <button className="button button-primary" disabled={busy}>
              {busy ? "Posting…" : "Publish discussion"} <Send size={16} />
            </button>
          </form>
        </section>
      )}
      <div className="pp-toolbar">
        <FilterTabs
          options={categories}
          value={category}
          onChange={setCategory}
        />
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search discussions"
        />
      </div>
      <ErrorNote message={error} />
      <div className="pp-community-layout">
        <section>
          {loading ? (
            <p role="status" className="pp-loading">
              Loading conversations…
            </p>
          ) : visible.length ? (
            visible.map((post) => (
              <article className="pp-discussion" key={post.id}>
                <div className="pp-discussion-top">
                  <span className="pp-avatar">
                    {String(
                      (typeof post.author === "string"
                        ? post.author
                        : post.author?.name) ||
                        post.authorName ||
                        "P",
                    ).slice(0, 1)}
                  </span>
                  <div>
                    <strong>
                      {(typeof post.author === "string"
                        ? post.author
                        : post.author?.name) ||
                        post.authorName ||
                        "Community member"}
                    </strong>
                    <span>
                      {readableDate(post.created_at || post.createdAt)}{" "}
                      <span aria-hidden="true">·</span> {post.category}
                    </span>
                  </div>
                  <span className="badge">
                    {list(post.replies).length} replies
                  </span>
                </div>
                <h2>{label(post)}</h2>
                <p className="pp-preserve">{post.body}</p>
                <DiscussionControls post={post} reload={reload} />
                <button
                  className="pp-text-link"
                  onClick={() =>
                    setExpanded(expanded === post.id ? null : post.id)
                  }
                  aria-expanded={expanded === post.id}
                >
                  <MessageSquare size={16} />{" "}
                  {expanded === post.id
                    ? "Hide conversation"
                    : "Join the conversation"}
                </button>
                {expanded === post.id && (
                  <div className="pp-replies">
                    {list(post.replies).map((item: any, index: number) => (
                      <div className="pp-reply" key={item.id || index}>
                        <strong>
                          {(typeof item.author === "string"
                            ? item.author
                            : item.author?.name) ||
                            item.authorName ||
                            "Community member"}
                        </strong>
                        <p className="pp-preserve">{item.body}</p>
                        <small>
                          {readableDate(item.created_at || item.createdAt)}
                        </small>
                      </div>
                    ))}
                    {user ? (
                      <form
                        onSubmit={(event) => reply(event, post.id)}
                        className="pp-form"
                      >
                        <label className="field">
                          Add your reply
                          <textarea
                            className="input"
                            name="body"
                            required
                            minLength={2}
                            maxLength={3000}
                            rows={3}
                            placeholder="Share something helpful…"
                          />
                        </label>
                        <button
                          className="button button-secondary"
                          disabled={busy}
                        >
                          {busy ? "Posting…" : "Post reply"} <Send size={15} />
                        </button>
                      </form>
                    ) : (
                      <button
                        className="button button-secondary"
                        onClick={openAuth}
                      >
                        Sign in to reply <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))
          ) : (
            <Empty
              title={
                query || category !== "All discussions"
                  ? "No matching conversations"
                  : "Be the first to start a conversation"
              }
            >
              Share a question, find collaborators, or post a useful AI
              resource.
            </Empty>
          )}
        </section>
        <aside className="pp-community-aside">
          <p className="eyebrow">A SPACE FOR EVERYONE</p>
          <h2>
            Stay curious.
            <br />
            Be generous.
          </h2>
          <ul>
            <li>Ask clear questions and share context.</li>
            <li>Credit the people and tools behind your work.</li>
            <li>Give useful, constructive feedback.</li>
            <li>Respect different skill levels and backgrounds.</li>
            <li>Keep personal information and credentials private.</li>
          </ul>
          <div className="pp-community-callout">
            <Users size={25} />
            <h3>Looking for your team?</h3>
            <p>
              Start a collaboration post with your idea, skills, and what you
              need.
            </p>
            <button
              className="pp-text-link"
              onClick={() => {
                if (user) {
                  setCompose(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                } else openAuth();
              }}
            >
              Find your people <ArrowUpRight size={16} />
            </button>
          </div>
        </aside>
      </div>
    </PageWrap>
  );
}
const interests = [
  "Generative AI",
  "Agentic AI",
  "Machine Learning",
  "Computer Vision",
  "Natural Language Processing",
  "AI Automation",
  "Prompt Engineering",
  "Multimodal AI",
];
function AboutPage() {
  const { content } = usePlatform();
  return (
    <PageWrap>
      <PageIntro
        eyebrow="ABOUT / PRISM AI AT RNSIT"
        title="Many minds. One brighter future."
      >
        We’re a student community exploring what artificial intelligence can
        become when curiosity meets collaboration.
      </PageIntro>
      <section className="pp-about-manifesto">
        <p className="eyebrow">EXPLORE. INNOVATE. IMPACT.</p>
        <h2>
          Connecting intelligence.
          <br />
          <span>Illuminating innovation.</span>
        </h2>
        <p>
          PRISM AI brings together students interested in building, learning,
          and researching artificial intelligence at RNS Institute of
          Technology. From a first experiment to an ambitious project, we make
          room for questions, practical exploration, and shared discovery.
        </p>
      </section>
      <div className="pp-two-col pp-mission-grid">
        <article>
          <span className="pp-section-number">01 / OUR VISION</span>
          <h2>
            Make possibility
            <br />a shared pursuit.
          </h2>
          <p>
            Build an inclusive community where students gain the knowledge,
            confidence, and collaborators to use AI thoughtfully and create work
            that matters.
          </p>
        </article>
        <article>
          <span className="pp-section-number">02 / OUR MISSION</span>
          <h2>
            Learn by doing.
            <br />
            Grow by sharing.
          </h2>
          <p>
            Connect learning with action through workshops, challenges,
            projects, research, open-source contributions, and peer support.
          </p>
        </article>
      </div>
      <section className="pp-section">
        <div className="pp-section-heading">
          <div>
            <p className="eyebrow">OUR AREAS OF INTEREST</p>
            <h2>Curiosity without boundaries.</h2>
          </div>
        </div>
        <div className="pp-interest-grid">
          {interests.map((interest, index) => (
            <Link to="/learn" key={interest}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{interest}</h3>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </section>
      <section className="pp-section">
        <div className="pp-section-heading">
          <div>
            <p className="eyebrow">THE PEOPLE BEHIND THE PRISM</p>
            <h2>Built on collective energy.</h2>
          </div>
          <Link className="pp-text-link" to="/recruitment">
            Find your role <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="pp-grid pp-team-grid">
          {list(content.team).map((person, index) => (
            <article className="pp-team-card" key={person.id || index}>
              <div className="pp-team-portrait">
                <Users size={45} />
                <span>PRISM AI</span>
              </div>
              <p className="eyebrow">{person.role || person.category}</p>
              <h3>
                {person.name || person.title || "Announcement forthcoming"}
              </h3>
              <p>
                {person.bio ||
                  person.description ||
                  "Official member details will be published by the club."}
              </p>
              <External href={person.linkedin} className="pp-text-link">
                LinkedIn <ArrowUpRight size={15} />
              </External>
            </article>
          ))}
        </div>
        {!list(content.team).length && (
          <Empty title="Meet the team, soon">
            Faculty coordinator and core team details will be published once
            confirmed by the club.
          </Empty>
        )}
      </section>
      <section className="pp-join-banner">
        <div>
          <p className="eyebrow">YOUR NEXT CHAPTER</p>
          <h2>There’s room for your kind of brilliance.</h2>
          <p>
            You don’t need all the answers. Bring your curiosity, and we’ll
            figure things out together.
          </p>
        </div>
        <Link className="button button-primary" to="/recruitment">
          Explore opportunities <ArrowUpRight size={18} />
        </Link>
      </section>
    </PageWrap>
  );
}
function NewsPage() {
  const { content } = usePlatform();
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("All updates");
  const news = list(content.news);
  const categories = [
    "All updates",
    ...new Set(news.map((item) => String(item.category || "AI"))),
  ] as string[];
  const visible = news.filter(
    (item) =>
      Matches({ item, query }) &&
      (category === "All updates" || category === item.category),
  );
  return (
    <PageWrap>
      <PageIntro
        eyebrow="SIGNALS / AI NEWS & UPDATES"
        title="Keep your perspective ahead."
      >
        Research, open source, and ideas worth a closer look. Read the original
        sources and make up your own mind.
      </PageIntro>
      <div className="pp-toolbar">
        <FilterTabs
          options={categories}
          value={category}
          onChange={setCategory}
        />
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search updates"
        />
      </div>
      <div className="pp-news-list">
        {visible.map((item, index) => (
          <article key={item.id} className="pp-news-row">
            <span className="pp-news-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <div className="pp-card-meta">
                <span className="eyebrow">{item.category}</span>
                <span className="muted">
                  {item.date || item.publishedAt
                    ? readableDate(item.date || item.publishedAt)
                    : "Source collection"}
                </span>
              </div>
              <h2>{label(item)}</h2>
              <p>{item.description}</p>
              <External
                href={item.url || item.sourceUrl}
                className="pp-text-link"
              >
                {item.source || "Read original source"}{" "}
                <ArrowUpRight size={16} />
              </External>
            </div>
            <div className={`pp-news-symbol pp-tone-${index % 3}`}>
              {index % 2 ? <Code2 size={37} /> : <Sparkles size={37} />}
            </div>
          </article>
        ))}
      </div>
      {!visible.length && <Empty title="No matching updates" />}
    </PageWrap>
  );
}
function AnnouncementsPage() {
  const { content } = usePlatform();
  const [category, setCategory] = useState("All announcements");
  const announcements = list(content.announcements);
  const categories = [
    "All announcements",
    ...new Set(announcements.map((item) => String(item.category || "Club"))),
  ] as string[];
  return (
    <PageWrap>
      <PageIntro eyebrow="THE NOTICEBOARD" title="Good things on the horizon">
        Club updates, open opportunities, deadlines, and the details that keep
        you in the loop.
      </PageIntro>
      <FilterTabs
        options={categories}
        value={category}
        onChange={setCategory}
      />
      <div className="pp-announcements">
        {announcements
          .filter(
            (item) =>
              category === "All announcements" || item.category === category,
          )
          .map((item) => (
            <article key={item.id} className="pp-announcement">
              <span className="pp-notice-icon">
                <Flag size={21} />
              </span>
              <div>
                <div className="pp-card-meta">
                  <span className="eyebrow">{item.category}</span>
                  <span className="muted">
                    {readableDate(item.date || item.createdAt)}
                  </span>
                </div>
                <h2>{label(item)}</h2>
                <p>{item.description || item.body}</p>
                {item.link?.startsWith("/") || item.href?.startsWith("/") ? (
                  <Link className="pp-text-link" to={item.link || item.href}>
                    Explore details <ArrowRight size={16} />
                  </Link>
                ) : (
                  <External
                    href={item.url || item.link || item.href}
                    className="pp-text-link"
                  >
                    Explore details <ArrowUpRight size={16} />
                  </External>
                )}
              </div>
            </article>
          ))}
      </div>
      {!announcements.length && (
        <Empty title="You’re all caught up">
          New club announcements will appear here.
        </Empty>
      )}
    </PageWrap>
  );
}
function GalleryPage() {
  const { content } = usePlatform();
  const [category, setCategory] = useState("All moments");
  const [selected, setSelected] = useState<RecordData | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const gallery = list(content.gallery);
  const categories = [
    "All moments",
    ...new Set(gallery.map((item) => String(item.category || "Community"))),
  ] as string[];
  useEffect(() => {
    if (!selected) return;
    const previous = document.activeElement as HTMLElement;
    dialog.current?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelected(null);
    }
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [selected]);
  return (
    <PageWrap>
      <PageIntro
        eyebrow="THE DIGITAL GALLERY"
        title="Moments that make a movement"
      >
        The workshops, experiments, and shared discoveries that bring our
        community to life.
      </PageIntro>
      {gallery.some((item) => !item.image && !item.url) && (
        <div className="pp-disclosure pp-gallery-disclosure">
          This launch collection contains abstract concept visuals. Official
          event photographs will be added by the club.
        </div>
      )}
      <FilterTabs
        options={categories}
        value={category}
        onChange={setCategory}
      />
      <div className="pp-gallery-grid">
        {gallery
          .filter(
            (item) => category === "All moments" || item.category === category,
          )
          .map((item, index) => (
            <button
              className={`pp-gallery-item pp-tone-${index % 3}`}
              key={item.id}
              onClick={() => setSelected(item)}
              aria-label={`View ${label(item)}`}
            >
              {item.image || item.url ? (
                <img
                  loading="lazy"
                  src={item.image || item.url}
                  alt={item.alt || label(item)}
                />
              ) : (
                <div className={`pp-gallery-art pp-gallery-art-${index % 4}`}>
                  <i />
                  <i />
                  <i />
                  <Sparkles size={42} />
                </div>
              )}
              <span className="pp-gallery-caption">
                <span>
                  <small>{item.category}</small>
                  <strong>{label(item)}</strong>
                </span>
                <Plus size={21} />
              </span>
              {!item.image && !item.url && (
                <span className="pp-concept-label">CONCEPT VISUAL</span>
              )}
            </button>
          ))}
      </div>
      {!gallery.length && (
        <Empty title="The story is just beginning">
          Official photographs will appear here after club events.
        </Empty>
      )}
      {selected && (
        <dialog
          ref={dialog}
          className="pp-gallery-expanded workflow-lightbox"
          aria-label={label(selected)}
          onCancel={() => setSelected(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <div className="pp-section-heading">
            <h2>{label(selected)}</h2>
            <button
              className="button button-secondary"
              onClick={() => setSelected(null)}
            >
              Close <span aria-hidden="true">×</span>
            </button>
          </div>
          {selected.image || selected.url ? (
            <img
              src={selected.image || selected.url}
              alt={selected.alt || label(selected)}
            />
          ) : (
            <div className="pp-feature-art">
              <Sparkles size={70} />
              <span>CONCEPT VISUAL / PRISM AI</span>
            </div>
          )}
          <p>{selected.description}</p>
          <span className="badge">{selected.category}</span>
        </dialog>
      )}
    </PageWrap>
  );
}
function PlaygroundPage() {
  const [tab, setTab] = useState("Prompt studio"),
    [text, setText] = useState(""),
    [goal, setGoal] = useState(""),
    [context, setContext] = useState(""),
    [format, setFormat] = useState("A concise, structured explanation"),
    [copied, setCopied] = useState(false);
  const { notify } = usePlatform();
  const analysis = useMemo(() => {
    const words = text.trim().match(/[\p{L}\p{N}'’-]+/gu) || [];
    const stop = new Set(
      "the a an and or is are to of in on for with that this it be as at by from i you we they your our".split(
        " ",
      ),
    );
    const frequency: Record<string, number> = {};
    words
      .map((word) => word.toLowerCase())
      .filter((word) => word.length > 3 && !stop.has(word))
      .forEach((word) => (frequency[word] = (frequency[word] || 0) + 1));
    return {
      words: words.length,
      characters: text.length,
      sentences: text.trim()
        ? text.split(/[.!?]+/).filter((value) => value.trim()).length
        : 0,
      keywords: Object.entries(frequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6),
    };
  }, [text]);
  const prompt = `TASK\n${goal.trim() || "[Describe the outcome you want]"}\n\nCONTEXT\n${context.trim() || "[Add your audience, background, and useful information]"}\n\nOUTPUT FORMAT\n${format}\n\nQUALITY CHECK\nState relevant assumptions. Ask for missing information when needed. Separate verified facts from uncertainty. Explain limitations and cite original sources where relevant.`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify(
        "Clipboard access is unavailable. Select and copy the prompt text.",
      );
    }
  }
  return (
    <PageWrap>
      <PageIntro
        eyebrow="EXPERIMENTS / AI PLAYGROUND"
        title="A little room to experiment."
      >
        Build a clearer prompt or explore the structure of a piece of text.
        Small tools for sharpening the way you work.
      </PageIntro>
      <div className="pp-disclosure">
        Early preview. These tools run locally in your browser. The prompt
        studio is a template builder; text insights use simple counting rules.
        No AI model is connected.
      </div>
      <FilterTabs
        options={["Prompt studio", "Text insights"]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Prompt studio" ? (
        <div className="pp-two-col">
          <section className="pp-playground-panel">
            <p className="eyebrow">01 / SHAPE YOUR INTENT</p>
            <h2>Clarity is a superpower.</h2>
            <div className="pp-form">
              <label className="field">
                What do you want to achieve?
                <textarea
                  className="input"
                  rows={3}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Explain retrieval-augmented generation to a first-year student…"
                />
              </label>
              <label className="field">
                What should the model know?
                <textarea
                  className="input"
                  rows={4}
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="Audience, background, constraints, examples…"
                />
              </label>
              <label className="field">
                How should the result be presented?
                <select
                  className="input"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                >
                  <option>A concise, structured explanation</option>
                  <option>A numbered step-by-step guide with examples</option>
                  <option>
                    A comparison table with pros, cons, and tradeoffs
                  </option>
                  <option>Documented code followed by an explanation</option>
                  <option>
                    A research outline with questions and source references
                  </option>
                </select>
              </label>
            </div>
          </section>
          <section className="pp-playground-panel pp-prompt-output">
            <div className="pp-card-meta">
              <p className="eyebrow">02 / YOUR STRUCTURED PROMPT</p>
              <button className="pp-text-link" onClick={copy}>
                {copied ? <Check size={15} /> : <Plus size={15} />}
                {copied ? "Copied" : "Copy prompt"}
              </button>
            </div>
            <pre>{prompt}</pre>
            <p className="pp-fineprint">
              Paste this into your preferred AI tool. Review its output: a
              well-structured prompt cannot guarantee correct results.
            </p>
          </section>
        </div>
      ) : (
        <div className="pp-two-col">
          <section className="pp-playground-panel">
            <p className="eyebrow">YOUR INPUT</p>
            <h2>Get to know your text.</h2>
            <label className="field">
              Text to explore
              <textarea
                className="input pp-text-input"
                rows={12}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={30000}
                placeholder="Paste a passage here. Your text stays in your browser."
              />
            </label>
          </section>
          <section className="pp-playground-panel">
            <p className="eyebrow">LOCAL TEXT INSIGHTS</p>
            <div className="pp-stat-grid">
              {[
                ["Words", analysis.words],
                ["Characters", analysis.characters],
                ["Sentences", analysis.sentences],
              ].map(([name, value]) => (
                <div key={name}>
                  <strong>{value}</strong>
                  <span>{name}</span>
                </div>
              ))}
            </div>
            <h3>Frequently used words</h3>
            {analysis.keywords.length ? (
              <div className="pp-keywords">
                {analysis.keywords.map(([word, count]) => (
                  <div key={word}>
                    <span>{word}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">
                Add some text to see its most frequent words.
              </p>
            )}
            <p className="pp-fineprint">
              Counts use word and punctuation rules. This tool does not
              understand sentiment, meaning, or writing quality.
            </p>
          </section>
        </div>
      )}
      <section className="pp-section">
        <p className="eyebrow">ON THE ROADMAP</p>
        <h2>The lab is growing.</h2>
        <p className="muted">
          Model-powered summarization, translation, vision, chat, sentiment
          analysis, and speech-to-text are planned for a future release with
          configured model access.
        </p>
      </section>
    </PageWrap>
  );
}
function NotFoundPage() {
  return (
    <PageWrap>
      <PageIntro
        eyebrow="404 / UNCHARTED TERRITORY"
        title="A little off the roadmap"
      >
        That page doesn’t exist here. There’s plenty more to explore.
      </PageIntro>
      <Link className="button button-primary" to="/">
        Back to the home planet <ArrowRight size={17} />
      </Link>
    </PageWrap>
  );
}
export default function PlatformPages() {
  return (
    <Routes>
      <Route path="events" element={<EventsPage />} />
      <Route path="events/:id" element={<EventPage />} />
      <Route path="projects" element={<ProjectsPage />} />
      <Route path="projects/submit" element={<ProjectSubmitPage />} />
      <Route path="projects/:id" element={<ProjectPage />} />
      <Route path="learn" element={<LearnPage />} />
      <Route path="roadmaps" element={<RoadmapsPage />} />
      <Route path="tools" element={<ToolsPage />} />
      <Route path="promptverse" element={<PromptversePage />} />
      <Route path="leaderboard" element={<LeaderboardPage />} />
      <Route path="community" element={<CommunityPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="news" element={<NewsPage />} />
      <Route path="gallery" element={<GalleryPage />} />
      <Route path="announcements" element={<AnnouncementsPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="recruitment" element={<RecruitmentPage />} />
      <Route path="playground" element={<PlaygroundPage />} />
      <Route path="admin" element={<AdminPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
