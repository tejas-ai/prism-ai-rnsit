import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Award,
  Bell,
  Check,
  Code2,
  Download,
  FileText,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import ContentEditor from "./ContentEditor";
import { api } from "../api";
import { usePlatform } from "../context";
import { AdminWorkflows, ContributionHistory } from "./WorkflowPages";
import {
  Empty,
  ErrorNote,
  External,
  PageIntro,
  PageWrap,
  readableDate,
  list,
  messageOf,
} from "./PlatformPages";

function SignIn({ admin = false }: { admin?: boolean }) {
  const { openAuth } = usePlatform();
  return (
    <div className="pp-gate">
      <ShieldCheck size={35} />
      <h2>
        {admin
          ? "A space for the people behind PRISM."
          : "Your journey starts here."}
      </h2>
      <p>
        {admin
          ? "Sign in with your administrator account to manage the platform."
          : "Create an account to save registrations, submit missions, and build your profile."}
      </p>
      <button className="button button-primary" onClick={openAuth}>
        Sign in or create an account <ArrowUpRight size={17} />
      </button>
    </div>
  );
}
export function ProfilePage() {
  const { user, refreshUser, notify, content } = usePlatform();
  const [loadedData, setData] = useState<any>(null);
  const data = loadedData?.user?.id === user?.id ? loadedData : null;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("Overview");
  async function reload() {
    const next = await api("/api/me");
    setData(next);
  }
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    if (user)
      api("/api/me")
        .then((next) => {
          if (active) setData(next);
        })
        .catch((e) => {
          if (active) setError(messageOf(e));
        });
    return () => {
      active = false;
    };
  }, [user?.id]);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const values: any = Object.fromEntries(new FormData(e.currentTarget));
    values.leaderboardVisible = values.leaderboardVisible === "on";
    values.skills = values.skills
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
    try {
      await api("/api/profile", {
        method: "PATCH",
        body: JSON.stringify(values),
      });
      await refreshUser();
      notify("Your profile has been updated.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api("/api/auth/logout", { method: "POST", body: "{}" });
      await refreshUser();
      setData(null);
      notify("You have signed out.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function unsubscribe() {
    setBusy(true);
    try {
      await api("/api/subscribe", { method: "DELETE", body: "{}" });
      await reload();
      notify("Notification preferences removed.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <PageWrap>
      <PageIntro
        eyebrow="YOUR SPACE / YOUR NEXT CHAPTER"
        title={
          user
            ? `Hello, ${user.name.split(" ")[0]}`
            : "A place for your progress"
        }
        action={
          user && (
            <button
              className="button button-secondary"
              onClick={logout}
              disabled={busy}
            >
              <LogOut size={16} /> Sign out
            </button>
          )
        }
      >
        Every small experiment is part of a bigger story. Keep yours moving.
      </PageIntro>
      {!user ? (
        <SignIn />
      ) : (
        <>
          <div className="pp-profile-banner">
            <div className="pp-profile-avatar">{user.name.charAt(0)}</div>
            <div>
              <h2>{user.name}</h2>
              <p>
                {[user.branch, user.year && `Year ${user.year}`]
                  .filter(Boolean)
                  .join(" · ") || "PRISM AI community"}
              </p>
              <span className="badge">{user.rank}</span>
            </div>
            <div className="pp-profile-points">
              <Trophy size={22} />
              <strong>{user.points}</strong>
              <span>CONTRIBUTION XP</span>
            </div>
          </div>
          <div
            className="pp-filters"
            role="group"
            aria-label="Profile sections"
          >
            {[
              "Overview",
              "Edit profile",
              "Contributions",
              "Certificates",
              "Notifications",
            ].map((item) => (
              <button
                key={item}
                className={tab === item ? "is-active" : ""}
                aria-pressed={tab === item}
                onClick={() => setTab(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <ErrorNote message={error} />
          {tab === "Overview" && (
            <>
              <div className="pp-stat-grid">
                {[
                  ["Event registrations", data?.registrations?.length || 0],
                  ["Mission submissions", data?.submissions?.length || 0],
                  ["Earned badges", user.badges.length],
                ].map(([name, count]) => (
                  <div key={name}>
                    <strong>{count}</strong>
                    <span>{name}</span>
                  </div>
                ))}
              </div>
              <div className="pp-two-col">
                <section className="pp-detail-section">
                  <h2>Your upcoming experiences</h2>
                  {list(data?.registrations).length ? (
                    list(data?.registrations).map((r: any) => (
                      <Link
                        key={r.id}
                        className="pp-activity-row"
                        to={`/events/${r.event_id}`}
                      >
                        <div>
                          <strong>{r.event?.title || "Event"}</strong>
                          <small>
                            {readableDate(r.event?.startsAt)} · {r.status}
                          </small>
                        </div>
                        <ArrowUpRight size={17} />
                      </Link>
                    ))
                  ) : (
                    <Empty title="Make your first connection">
                      <Link to="/events">Explore the event calendar</Link>.
                    </Empty>
                  )}
                </section>
                <section className="pp-detail-section">
                  <h2>Your mission log</h2>
                  {list(data?.submissions).length ? (
                    list(data.submissions).map((s: any) => (
                      <div key={s.id} className="pp-activity-row">
                        <div>
                          <strong>{s.title}</strong>
                          <small>
                            {s.mission?.title} · {s.points} XP
                          </small>
                        </div>
                        <span className="badge">{s.status}</span>
                      </div>
                    ))
                  ) : (
                    <Empty title="A challenge is waiting">
                      <Link to="/promptverse">
                        Find your first PromptVerse mission
                      </Link>
                      .
                    </Empty>
                  )}
                </section>
              </div>
              <section className="pp-detail-section">
                <h2>Applications & achievements</h2>
                {list(data?.applications).map((a: any) => (
                  <div key={a.id} className="pp-activity-row">
                    <div>
                      <strong>{a.team}</strong>
                      <small>Applied {readableDate(a.created_at)}</small>
                    </div>
                    <span className="badge">{a.status}</span>
                  </div>
                ))}
                {user.badges.length ? (
                  <div className="pp-tags">
                    {user.badges.map((b: string) => (
                      <span key={b}>
                        <Award size={14} /> {b}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted">
                    Keep exploring. Badge thresholds:{" "}
                    {list(content.gamification?.levels)
                      .slice(1)
                      .map((level) => `${level.name} (${level.threshold} XP)`)
                      .join(", ")}
                    . Only reviewed contributions earn points.
                  </p>
                )}
                {user.role === "admin" && (
                  <Link className="button button-secondary" to="/admin">
                    Open the admin dashboard <ArrowUpRight size={17} />
                  </Link>
                )}
              </section>
            </>
          )}
          {tab === "Contributions" && <ContributionHistory data={data} />}
          {tab === "Edit profile" && (
            <form className="pp-profile-form pp-form" onSubmit={save}>
              <div className="pp-form-row">
                <label className="field">
                  Display name
                  <input
                    className="input"
                    name="name"
                    defaultValue={user.name}
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </label>
                <label className="field">
                  Email address
                  <input
                    className="input"
                    value={user.email}
                    disabled
                    readOnly
                  />
                </label>
              </div>
              <div className="pp-form-row">
                <label className="field">
                  Branch
                  <input
                    className="input"
                    name="branch"
                    defaultValue={user.branch}
                    maxLength={80}
                    placeholder="Computer Science & Engineering"
                  />
                </label>
                <label className="field">
                  Year
                  <select
                    className="input"
                    name="year"
                    defaultValue={user.year}
                  >
                    <option value="">Choose a year</option>
                    {["1", "2", "3", "4", "Alumni"].map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="field">
                Skills, separated by commas
                <input
                  className="input"
                  name="skills"
                  defaultValue={user.skills.join(", ")}
                  maxLength={600}
                  placeholder="Python, machine learning, React"
                />
              </label>
              <div className="pp-form-row">
                <label className="field">
                  GitHub profile
                  <input
                    className="input"
                    name="github"
                    type="url"
                    defaultValue={user.github}
                    placeholder="https://github.com/you"
                  />
                </label>
                <label className="field">
                  LinkedIn profile
                  <input
                    className="input"
                    name="linkedin"
                    type="url"
                    defaultValue={user.linkedin}
                    placeholder="https://linkedin.com/in/you"
                  />
                </label>
              </div>
              <label className="field">
                A little about you
                <textarea
                  className="input"
                  name="bio"
                  defaultValue={user.bio}
                  maxLength={1000}
                  placeholder="What are you curious about?"
                />
              </label>
              <label className="workflow-consent">
                <input
                  type="checkbox"
                  name="leaderboardVisible"
                  defaultChecked={user.leaderboardVisible}
                />
                <span>
                  Show my name, branch, year, rank, and verified points on the
                  public leaderboard. My email and private activity stay
                  private.
                </span>
              </label>
              <button className="button button-primary" disabled={busy}>
                <Save size={16} /> {busy ? "Saving…" : "Save profile"}
              </button>
            </form>
          )}
          {tab === "Certificates" && (
            <section className="pp-detail-section">
              <h2>Milestones worth keeping.</h2>
              <p className="muted">
                Certificates appear after an administrator verifies your
                attendance at a real club event.
              </p>
              {list(data?.certificates).length ? (
                list(data.certificates).map((c: any) => (
                  <div className="pp-activity-row" key={c.id}>
                    <Award size={25} />
                    <div>
                      <strong>{c.event_title}</strong>
                      <small>
                        {c.participant_name} · {readableDate(c.created_at)}
                      </small>
                      <small>Verification ID: {c.id}</small>
                    </div>
                    <button
                      className="button button-secondary"
                      onClick={() => {
                        const blob = new Blob(
                          [
                            `PRISM AI — Verified Participation\n\n${c.participant_name}\n${c.event_title}\nIssued: ${c.created_at}\nVerification ID: ${c.id}\n\nVerify: ${window.location.origin}/api/certificates/${c.id}`,
                          ],
                          { type: "text/plain" },
                        );
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `prism-certificate-${c.id}.txt`;
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      }}
                    >
                      <Download size={15} /> Download record
                    </button>
                  </div>
                ))
              ) : (
                <Empty title="Your milestones are ahead of you">
                  Participation in demonstration events does not generate real
                  certificates.
                </Empty>
              )}
            </section>
          )}
          {tab === "Notifications" && (
            <section className="pp-detail-section">
              <h2>Stay connected to what matters.</h2>
              {data?.notifications?.length ? (
                <>
                  <div className="pp-tags">
                    {data.notifications.map((n: string) => (
                      <span key={n}>{n}</span>
                    ))}
                  </div>
                  <p className="pp-fineprint">
                    These interests are saved. Email delivery begins only after
                    the club connects its mailing service.
                  </p>
                  <button
                    className="button button-secondary"
                    disabled={busy}
                    onClick={unsubscribe}
                  >
                    Remove my notification preferences
                  </button>
                </>
              ) : (
                <>
                  <p className="muted">
                    No notification preferences saved. Use “Stay in the loop” in
                    the footer to choose your interests.
                  </p>
                  <Link className="button button-secondary" to="/announcements">
                    Read the latest announcements <Bell size={16} />
                  </Link>
                </>
              )}
            </section>
          )}
        </>
      )}
    </PageWrap>
  );
}

export function RecruitmentPage() {
  const { user, openAuth, notify } = usePlatform();
  const [selected, setSelected] = useState("Research & Projects");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const teams = [
    [
      "Research & Projects",
      "Ask bold questions. Turn ideas into experiments and open-source work.",
    ],
    [
      "Webmaster",
      "Build the digital home of PRISM AI. Design, develop, and improve.",
    ],
    [
      "Social Media",
      "Make our work resonate. Tell stories that spark curiosity.",
    ],
    [
      "PR / Event Management",
      "Bring people together. Shape the experiences that define the club.",
    ],
    [
      "Technical Team",
      "Make ideas work. Lead hands-on sessions and support community builds.",
    ],
  ];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return openAuth();
    setBusy(true);
    setError("");
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));
      await api("/api/applications", {
        method: "POST",
        body: JSON.stringify({ ...data, team: selected }),
      });
      setDone(true);
      notify("Your interest has been recorded. Track it from your profile.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <PageWrap>
      <PageIntro
        eyebrow="RECRUITMENT / BUILD WITH US"
        title="Bring your kind of brilliant"
      >
        There are many ways to make an impact. Find the team that feels like
        your next chapter.
      </PageIntro>
      <div className="pp-disclosure">
        <strong>Expression of interest · Early preview.</strong> Openings and
        interview dates are awaiting club confirmation. You can save an
        application here and track its review status. Resume uploads and
        interview booking are planned for a future release.
      </div>
      <div className="pp-detail-layout">
        <div className="pp-recruitment-teams">
          {teams.map(([team, description], i) => (
            <button
              key={team}
              className={`pp-team-option ${selected === team ? "is-active" : ""}`}
              aria-pressed={selected === team}
              onClick={() => {
                setSelected(team);
                setDone(false);
              }}
            >
              <span>0{i + 1}</span>
              <div>
                <h2>{team}</h2>
                <p>{description}</p>
              </div>
              {selected === team ? (
                <Check size={20} />
              ) : (
                <ArrowUpRight size={20} />
              )}
            </button>
          ))}
        </div>
        <aside className="pp-sticky-card">
          <p className="eyebrow">YOUR NEXT CHAPTER</p>
          <h2>{done ? "You’re on our radar." : "Show us your spark."}</h2>
          {done ? (
            <div className="pp-success">
              <Check size={30} />
              <p>Your application for {selected} has been saved.</p>
              <Link className="button button-primary" to="/profile">
                Track your application <ArrowUpRight size={17} />
              </Link>
            </div>
          ) : (
            <form className="pp-form" onSubmit={submit}>
              <span className="badge">{selected}</span>
              <label className="field">
                Portfolio, GitHub, or resume link
                <input
                  className="input"
                  type="url"
                  name="portfolio"
                  placeholder="https://…"
                />
              </label>
              <label className="field">
                What would you love to contribute?
                <textarea
                  className="input"
                  name="motivation"
                  minLength={30}
                  maxLength={5000}
                  rows={6}
                  required
                  placeholder="Tell us about your interests, ideas, and what you’d like to learn. At least 30 characters."
                />
              </label>
              <ErrorNote message={error} />
              <button className="button button-primary pp-full" disabled={busy}>
                {busy
                  ? "Sending…"
                  : user
                    ? "Express your interest"
                    : "Sign in to apply"}
                <ArrowUpRight size={17} />
              </button>
              <p className="pp-fineprint">
                Your application is visible to club administrators. Share only
                information you are comfortable providing.
              </p>
            </form>
          )}
        </aside>
      </div>
    </PageWrap>
  );
}

const templates: Record<string, any> = {
  impact: { value: 0, suffix: "", verified: false, sourceUrl: "" },
  socials: { url: "" },
  events: {
    startsAt: "",
    endsAt: "",
    venue: "",
    time: "",
    status: "upcoming",
    capacity: 100,
    registrationOpen: true,
    schedule: [],
    speakers: [],
    demo: false,
  },
  projects: {
    problem: "",
    solution: "",
    technologies: [],
    team: [],
    github: "",
    demoUrl: "",
    researchUrl: "",
    futureScope: "",
    demo: false,
  },
  missions: {
    deadline: "",
    status: "active",
    maxPoints: 250,
    instructions: [],
    allowedTools: [],
    demo: false,
  },
  resources: { url: "", type: "Documentation", level: "Beginner" },
  tools: { url: "", howTo: [], useCases: [], example: "", tutorial: "" },
  news: { url: "", source: "", date: "" },
  gallery: { image: "", alt: "" },
  team: { name: "", role: "", bio: "", linkedin: "" },
  announcements: { date: new Date().toISOString().slice(0, 10), pinned: false },
};

export function AdminPage() {
  const { user, refreshContent, notify } = usePlatform();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("Overview");
  const [collection, setCollection] = useState("events");
  const [edit, setEdit] = useState<any>(null);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [posts, setPosts] = useState<any[]>([]);
  async function reload() {
    const result = await api("/api/admin");
    setData(result);
  }
  useEffect(() => {
    if (user?.role === "admin") {
      reload().catch((e) => setError(messageOf(e)));
      api("/api/community")
        .then((x) => setPosts(x.posts))
        .catch(() => {});
    }
  }, [user]);
  async function action(path: string, body: any, method = "PATCH") {
    setBusy(true);
    setError("");
    try {
      await api(path, { method, body: JSON.stringify(body) });
      await reload();
      await refreshContent();
      notify("Changes saved.");
      return true;
    } catch (e) {
      setError(messageOf(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function saveContent(body: any) {
    const ok = await action(
      `/api/admin/content/${collection}${edit.id ? `/${edit.id}` : ""}`,
      body,
      edit.id ? "PATCH" : "POST",
    );
    if (ok) setEdit(null);
  }
  const collections = Object.keys(data?.collections || templates);
  return (
    <PageWrap>
      <PageIntro
        eyebrow="ADMIN / THE CONTROL ROOM"
        title="Make the next chapter happen"
      >
        Manage the experiences, stories, and people that bring PRISM AI to life.
      </PageIntro>
      {!user ? (
        <SignIn admin />
      ) : user.role !== "admin" ? (
        <div className="pp-gate">
          <ShieldCheck size={35} />
          <h2>This space needs an admin key.</h2>
          <p>
            You’re signed in as a student. Administrator privileges are
            configured by the server owner.
          </p>
          <Link className="button button-secondary" to="/profile">
            Back to your space <ArrowUpRight size={17} />
          </Link>
        </div>
      ) : (
        <>
          <div
            className="pp-filters pp-admin-tabs"
            role="group"
            aria-label="Admin sections"
          >
            {[
              "Overview",
              "Content",
              "Registrations",
              "Submissions",
              "Applications",
              "Members",
              "Subscribers",
              "Discussions",
              "Project reviews",
              "Points & levels",
              "Reports",
              "Audit log",
            ].map((t) => (
              <button
                key={t}
                className={tab === t ? "is-active" : ""}
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
              >
                {t}
              </button>
            ))}
          </div>
          <ErrorNote message={error} />
          {!data ? (
            <p className="pp-loading">Loading your control room…</p>
          ) : (
            <>
              {[
                "Project reviews",
                "Points & levels",
                "Reports",
                "Audit log",
              ].includes(tab) && (
                <AdminWorkflows
                  key={tab}
                  panel={tab}
                  members={data.members || []}
                />
              )}
              {tab === "Overview" && (
                <>
                  <div className="pp-stat-grid pp-admin-stats">
                    {Object.entries(data.counts).map(([k, v]) => (
                      <div key={k}>
                        <strong>{String(v)}</strong>
                        <span>{k.replace(/([A-Z])/g, " $1")}</span>
                      </div>
                    ))}
                  </div>
                  <section className="pp-detail-section">
                    <h2>Where curiosity is going</h2>
                    <p className="pp-fineprint">
                      Aggregated page requests, including refreshes. These are
                      not unique visitor counts.
                    </p>
                    <div className="pp-table-wrap">
                      <table className="pp-table">
                        <thead>
                          <tr>
                            <th>Day</th>
                            <th>Page</th>
                            <th>Views</th>
                          </tr>
                        </thead>
                        <tbody>
                          {list(data.analytics).map((a: any) => (
                            <tr key={`${a.day}${a.path}`}>
                              <td>{a.day}</td>
                              <td>{a.path}</td>
                              <td>{a.views}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}
              {tab === "Content" && (
                <>
                  <div className="pp-toolbar">
                    <label className="field">
                      Collection
                      <select
                        className="input"
                        value={collection}
                        onChange={(e) => {
                          setCollection(e.target.value);
                          setEdit(null);
                        }}
                        aria-label="Content collection"
                      >
                        {collections.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="button button-primary"
                      onClick={() => {
                        setEdit({
                          title: "",
                          description: "",
                          category: "General",
                          ...templates[collection],
                        });
                        setError("");
                      }}
                    >
                      <Plus size={16} /> Add{" "}
                      {collection === "news" ? "update" : "item"}
                    </button>
                  </div>
                  {edit && (
                    <ContentEditor
                      key={`${collection}-${edit.id || "new"}`}
                      error={error}
                      collection={collection}
                      edit={edit}
                      busy={busy}
                      onSave={saveContent}
                      onCancel={() => setEdit(null)}
                    />
                  )}
                  <div className="pp-admin-list">
                    {list(data.collections[collection]).map((record: any) => (
                      <div className="pp-admin-record" key={record.id}>
                        <div>
                          <span className="eyebrow">
                            {record.category}
                            {record.demo ? " / DEMO" : ""}
                          </span>
                          <h3>{record.title}</h3>
                          <p>{record.description}</p>
                        </div>
                        <div className="pp-admin-record-actions">
                          <button
                            className="button button-secondary"
                            onClick={() => {
                              setEdit(record);
                              setError("");
                            }}
                            disabled={busy}
                          >
                            Edit
                          </button>
                          {confirmDelete === record.id ? (
                            <>
                              <button
                                className="button pp-danger"
                                onClick={async () => {
                                  if (
                                    await action(
                                      `/api/admin/content/${collection}/${record.id}`,
                                      {},
                                      "DELETE",
                                    )
                                  )
                                    setConfirmDelete("");
                                }}
                                disabled={busy}
                              >
                                Confirm deletion
                              </button>
                              <button
                                className="icon-button"
                                onClick={() => setConfirmDelete("")}
                                aria-label="Cancel deletion"
                              >
                                <X size={15} />
                              </button>
                            </>
                          ) : (
                            <button
                              className="icon-button"
                              onClick={() => setConfirmDelete(record.id)}
                              aria-label={`Delete ${record.title}`}
                              disabled={busy}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {tab === "Registrations" && (
                <div className="pp-admin-list">
                  {list(data.registrations).length ? (
                    data.registrations.map((r: any) => (
                      <div className="pp-admin-record" key={r.id}>
                        <div>
                          <h3>{r.name}</h3>
                          <p>
                            {r.email} ·{" "}
                            {data.collections.events.find(
                              (e: any) => e.id === r.event_id,
                            )?.title || r.event_id}
                          </p>
                          <span className="badge">{r.status}</span>
                        </div>
                        <div className="pp-admin-record-actions">
                          <button
                            className="button button-secondary"
                            disabled={busy || r.status === "attended"}
                            onClick={() =>
                              action(`/api/admin/registrations/${r.id}`, {
                                status: "attended",
                              })
                            }
                          >
                            Verify attendance
                          </button>
                          <button
                            className="button button-secondary"
                            disabled={busy || r.status !== "attended"}
                            onClick={() =>
                              action(
                                `/api/admin/registrations/${r.id}/certificate`,
                                {},
                                "POST",
                              )
                            }
                          >
                            <Award size={15} /> Issue certificate
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <Empty title="No registrations yet" />
                  )}
                </div>
              )}
              {tab === "Submissions" && (
                <div className="pp-admin-list">
                  {list(data.submissions).length ? (
                    data.submissions.map((s: any) => (
                      <form
                        className="pp-admin-record"
                        key={s.id}
                        onSubmit={(e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          action(`/api/admin/submissions/${s.id}`, {
                            status: f.get("status"),
                            points: Number(f.get("points")),
                          });
                        }}
                      >
                        <div>
                          <p className="eyebrow">
                            {s.name} / {s.status}
                          </p>
                          <h3>{s.title}</h3>
                          <p>{s.description}</p>
                          <External className="pp-text-link" href={s.url}>
                            Review solution <ArrowUpRight size={14} />
                          </External>
                        </div>
                        <div className="pp-review-fields">
                          <label className="field">
                            Decision
                            <select
                              className="input"
                              name="status"
                              defaultValue={s.status}
                              disabled={!!s.awarded}
                            >
                              <option>pending</option>
                              <option>approved</option>
                              <option>rejected</option>
                            </select>
                          </label>
                          <label className="field">
                            XP
                            <input
                              className="input"
                              name="points"
                              type="number"
                              min={0}
                              max={
                                data.collections.missions.find(
                                  (m: any) => m.id === s.mission_id,
                                )?.maxPoints ?? 250
                              }
                              defaultValue={s.points || 0}
                              disabled={!!s.awarded}
                            />
                          </label>
                          <button
                            className="button button-primary"
                            disabled={busy || !!s.awarded}
                          >
                            {s.awarded ? "Awarded & locked" : "Save review"}
                          </button>
                        </div>
                      </form>
                    ))
                  ) : (
                    <Empty title="No missions to review yet" />
                  )}
                </div>
              )}
              {tab === "Applications" && (
                <div className="pp-admin-list">
                  {list(data.applications).length ? (
                    data.applications.map((a: any) => (
                      <form
                        className="pp-admin-record"
                        key={a.id}
                        onSubmit={(e) => {
                          e.preventDefault();
                          action(`/api/admin/applications/${a.id}`, {
                            status: new FormData(e.currentTarget).get("status"),
                          });
                        }}
                      >
                        <div>
                          <p className="eyebrow">{a.team}</p>
                          <h3>{a.name}</h3>
                          <p>{a.email}</p>
                          <p>{a.motivation}</p>
                          <External href={a.portfolio} className="pp-text-link">
                            Portfolio or resume <ArrowUpRight size={14} />
                          </External>
                        </div>
                        <div className="pp-review-fields">
                          <label className="field">
                            Application status
                            <select
                              className="input"
                              name="status"
                              defaultValue={a.status}
                            >
                              {[
                                "submitted",
                                "reviewing",
                                "interview",
                                "accepted",
                                "rejected",
                              ].map((x) => (
                                <option key={x}>{x}</option>
                              ))}
                            </select>
                          </label>
                          <button
                            className="button button-secondary"
                            disabled={busy}
                          >
                            Save status
                          </button>
                        </div>
                      </form>
                    ))
                  ) : (
                    <Empty title="No applications yet" />
                  )}
                </div>
              )}
              {tab === "Members" && (
                <div className="pp-table-wrap">
                  <table className="pp-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>XP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list(data.members).map((m: any) => (
                        <tr key={m.id}>
                          <td>{m.name}</td>
                          <td>{m.email}</td>
                          <td>{m.role}</td>
                          <td>{m.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {tab === "Subscribers" && (
                <>
                  <p className="pp-disclosure">
                    Saved interests only. Connect and configure an email
                    delivery service before sending notifications. Public
                    subscriptions require verified consent before mailing.
                  </p>
                  <div className="pp-table-wrap">
                    <table className="pp-table">
                      <thead>
                        <tr>
                          <th>Email</th>
                          <th>Interests</th>
                          <th>Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {list(data.subscribers).map((s: any) => (
                          <tr key={s.id}>
                            <td>{s.email}</td>
                            <td>{s.categories.join(", ")}</td>
                            <td>{readableDate(s.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              {tab === "Discussions" && (
                <div className="pp-admin-list">
                  {posts.length ? (
                    posts.map((p) => (
                      <div className="pp-admin-record" key={p.id}>
                        <div>
                          <h3>{p.title}</h3>
                          <p>
                            {p.author} · {p.category}
                          </p>
                          <p>{p.body}</p>
                        </div>
                        <button
                          className="button pp-danger"
                          disabled={busy}
                          onClick={async () => {
                            if (confirmDelete !== p.id) {
                              setConfirmDelete(p.id);
                              return;
                            }
                            if (
                              await action(
                                `/api/community/${p.id}`,
                                {},
                                "DELETE",
                              )
                            ) {
                              setPosts(posts.filter((x) => x.id !== p.id));
                              setConfirmDelete("");
                            }
                          }}
                        >
                          {confirmDelete === p.id
                            ? "Confirm removal"
                            : "Remove discussion"}
                        </button>
                      </div>
                    ))
                  ) : (
                    <Empty title="No discussions to moderate" />
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </PageWrap>
  );
}
