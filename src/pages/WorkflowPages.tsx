import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Send, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { usePlatform } from "../context";
import {
  Empty,
  ErrorNote,
  External,
  PageIntro,
  PageWrap,
  readableDate,
  messageOf,
  list,
} from "./PlatformPages";

export function ProjectSubmitPage() {
  const { user, openAuth, notify } = usePlatform();
  const [projects, setProjects] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let active = true;
    setProjects([]);
    if (user)
      api("/api/projects/mine")
        .then((data) => {
          if (active) setProjects(data.projects);
        })
        .catch((e) => {
          if (active) setError(messageOf(e));
        });
    return () => {
      active = false;
    };
  }, [user?.id]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      const result = await api("/api/projects/submit", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      setProjects((previous) => [result.projectSubmission, ...previous]);
      setSaved(true);
      form.reset();
      notify("Project saved for editorial review.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <PageWrap className="project-submit-page">
      <PageIntro
        eyebrow="THE BUILD LAB / SHARE YOUR WORK"
        title="Give your idea a place to grow."
        action={
          <Link to="/projects" className="button button-secondary">
            Explore projects <ArrowUpRight size={17} />
          </Link>
        }
      >
        Tell us what you built, who helped, and how it works. An administrator
        reviews every submission before it appears in the public showcase.
      </PageIntro>
      {!user ? (
        <div className="pp-gate">
          <ShieldCheck size={32} />
          <h2>Your work. Your name.</h2>
          <p>Sign in to submit a project and follow its review.</p>
          <button className="button button-primary" onClick={openAuth}>
            Sign in to submit
          </button>
        </div>
      ) : (
        <div className="pp-detail-layout workflow-layout">
          <form className="pp-detail-section pp-form" onSubmit={submit}>
            <h2>From experiment to showcase.</h2>
            <div className="pp-form-row">
              <label className="field">
                Project title
                <input name="title" required minLength={3} maxLength={180} />
              </label>
              <label className="field">
                Category
                <select name="category" aria-label="Category">
                  {[
                    "AI Agents",
                    "Generative AI",
                    "Computer Vision",
                    "Machine Learning",
                    "Automation",
                    "NLP",
                    "Research",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              Short description
              <textarea
                name="description"
                required
                minLength={20}
                maxLength={3000}
                rows={3}
              />
            </label>
            <label className="field">
              Problem statement
              <textarea
                name="problem"
                required
                minLength={20}
                maxLength={6000}
                rows={4}
              />
            </label>
            <label className="field">
              Your solution
              <textarea
                name="solution"
                required
                minLength={20}
                maxLength={6000}
                rows={4}
              />
            </label>
            <div className="pp-form-row">
              <label className="field">
                Technologies (comma separated)
                <input
                  name="technologies"
                  maxLength={1000}
                  placeholder="Python, PyTorch, React"
                />
              </label>
              <label className="field">
                Team members (comma separated)
                <input name="team" maxLength={1000} />
              </label>
            </div>
            {(
              [
                ["github", "GitHub repository"],
                ["demoUrl", "Live demo"],
                ["researchUrl", "Research paper"],
              ] as const
            ).map(([name, title]) => (
              <label className="field" key={name}>
                {title} (optional HTTPS URL)
                <input
                  name={name}
                  type="url"
                  pattern="https://.*"
                  maxLength={2000}
                  placeholder="https://"
                />
              </label>
            ))}
            <label className="field">
              Future scope
              <textarea name="futureScope" maxLength={3000} rows={3} />
            </label>
            <ErrorNote message={error} />
            <p className="submission-privacy">
              Share only material you have permission to publish. Keep
              credentials and personal contact details out of your submission.
            </p>
            {saved && (
              <p className="workflow-success" role="status">
                <Check size={18} /> Saved. Your project is awaiting review.
              </p>
            )}
            <button className="button button-primary" disabled={busy}>
              <Send size={17} />{" "}
              {busy ? "Saving your work…" : "Submit for review"}
            </button>
          </form>
          <aside className="pp-detail-section">
            <p className="eyebrow">YOUR SUBMISSIONS</p>
            <h2>A little progress, recorded.</h2>
            {projects.length ? (
              projects.map((project) => (
                <article className="workflow-record" key={project.id}>
                  <span className="badge">{project.status}</span>
                  <h3>{project.data.title}</h3>
                  <p>
                    {project.review_note ||
                      "Your editorial review will appear here."}
                  </p>
                  <small>{readableDate(project.created_at)}</small>
                </article>
              ))
            ) : (
              <p className="muted">
                Your submitted projects and review notes will appear here.
              </p>
            )}
          </aside>
        </div>
      )}
    </PageWrap>
  );
}

export function ContributionHistory({ data }: { data: any }) {
  return (
    <section className="pp-detail-section">
      <p className="eyebrow">YOUR CONTRIBUTIONS</p>
      <h2>Every award has a story.</h2>
      <p className="muted">
        Awards and corrections stay in your history. Only administrator-verified
        contributions earn XP.
      </p>
      {list(data?.pointsLedger).map((entry) => (
        <article className="workflow-record" key={entry.id}>
          <div className="workflow-row">
            <strong>
              {entry.delta > 0 ? "+" : ""}
              {entry.delta} XP
            </strong>
            <span className="badge">{entry.category}</span>
          </div>
          <p>{entry.reason}</p>
          <small>{readableDate(entry.created_at)}</small>
          {entry.evidence_url && (
            <External href={entry.evidence_url} className="pp-text-link">
              View evidence <ArrowUpRight size={15} />
            </External>
          )}
        </article>
      ))}
      {!data?.pointsLedger?.length && (
        <p className="muted">
          Your first verified contribution is ahead of you.
        </p>
      )}
      <h3>Project reviews</h3>
      {list(data?.projects).map((project) => (
        <div className="workflow-record" key={project.id}>
          <strong>{project.data.title}</strong>
          <span className="badge">{project.status}</span>
          <p>{project.review_note || "Awaiting editorial review."}</p>
        </div>
      ))}
      <Link to="/projects/submit" className="pp-text-link">
        Share a project <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}

export function DiscussionControls({
  post,
  reload,
}: {
  post: any;
  reload: () => Promise<void>;
}) {
  const { user, notify } = usePlatform();
  const [mode, setMode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const owner = user.id === post.user_id || user.role === "admin";
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(
        `/api/community/${post.id}${mode === "report" ? "/report" : ""}`,
        {
          method:
            mode === "edit" ? "PATCH" : mode === "delete" ? "DELETE" : "POST",
          body: JSON.stringify(
            Object.fromEntries(new FormData(event.currentTarget)),
          ),
        },
      );
      await reload();
      setMode("");
      notify(
        mode === "report"
          ? "Report saved for moderator review."
          : mode === "delete"
            ? "Discussion removed."
            : "Discussion updated.",
      );
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="workflow-discussion-controls">
      <div className="workflow-row">
        {owner && (
          <>
            <button
              className="pp-text-link"
              onClick={() => (
                setError(""),
                setMode(mode === "edit" ? "" : "edit")
              )}
            >
              Edit discussion
            </button>
            <button
              className="pp-text-link"
              onClick={() => (
                setError(""),
                setMode(mode === "delete" ? "" : "delete")
              )}
            >
              Remove discussion
            </button>
          </>
        )}
        <button
          className="pp-text-link"
          onClick={() => (
            setError(""),
            setMode(mode === "report" ? "" : "report")
          )}
        >
          Report discussion
        </button>
      </div>
      {mode && (
        <form className="pp-form" key={mode} onSubmit={submit}>
          {mode === "edit" ? (
            <>
              <label className="field">
                Discussion title
                <input
                  name="title"
                  defaultValue={post.title}
                  required
                  minLength={5}
                  maxLength={180}
                />
              </label>
              <label className="field">
                Discussion message
                <textarea
                  name="body"
                  defaultValue={post.body}
                  required
                  minLength={10}
                  maxLength={6000}
                  rows={4}
                />
              </label>
            </>
          ) : mode === "report" ? (
            <label className="field">
              Reason for reporting
              <textarea
                name="reason"
                required
                minLength={10}
                maxLength={1500}
                placeholder="Help moderators understand what needs review."
              />
            </label>
          ) : (
            <p>
              Remove this discussion and its replies? This action cannot be
              undone.
            </p>
          )}
          <ErrorNote message={error} />
          <div className="workflow-row">
            <button disabled={busy} className="button button-secondary">
              {busy
                ? "Saving…"
                : mode === "edit"
                  ? "Save discussion"
                  : mode === "delete"
                    ? "Confirm removal"
                    : "Send report"}
            </button>
            <button
              type="button"
              className="pp-text-link"
              onClick={() => setMode("")}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

const panelPaths: Record<string, string> = {
  "Project reviews": "projects",
  "Points & levels": "points",
  "Audit log": "audit",
  Reports: "reports",
};
export function AdminWorkflows({
  panel,
  members,
}: {
  panel: string;
  members: any[];
}) {
  const { refreshContent, notify } = usePlatform();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [awardKey, setAwardKey] = useState(() => crypto.randomUUID());
  const [reverseId, setReverseId] = useState("");
  const path = `/api/admin/${panelPaths[panel]}?page=${page}`;
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    api(path)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e) => {
        if (active) setError(messageOf(e));
      });
    return () => {
      active = false;
    };
  }, [path]);
  async function save(endpoint: string, body: any, method = "PATCH") {
    setBusy(true);
    setError("");
    try {
      await api(endpoint, { method, body: JSON.stringify(body) });
      setData(await api(path));
      await refreshContent();
      notify("Verified change saved.");
      return true;
    } catch (e) {
      setError(messageOf(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function award(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (
      await save(
        "/api/admin/points",
        { ...values, points: Number(values.points), idempotencyKey: awardKey },
        "POST",
      )
    ) {
      setAwardKey(crypto.randomUUID());
      form.reset();
    }
  }
  return (
    <section className="pp-detail-section workflow-panel">
      <p className="eyebrow">ADMIN / VERIFIED WORKFLOWS</p>
      <h2>{panel}</h2>
      <ErrorNote message={error} />
      {!data ? (
        <p role="status">Loading records…</p>
      ) : (
        <>
          {panel === "Project reviews" && (
            <>
              {!data.projects.length && (
                <Empty title="The review queue is clear" />
              )}
              {data.projects.map((project: any) => (
                <article className="workflow-record" key={project.id}>
                  <div className="workflow-row">
                    <h3>{project.data.title}</h3>
                    <span className="badge">{project.status}</span>
                  </div>
                  <p>
                    Submitted by {project.author} ·{" "}
                    {readableDate(project.created_at)}
                  </p>
                  <p>{project.data.description}</p>
                  <details>
                    <summary>Read project and evidence</summary>
                    <h4>Problem</h4>
                    <p>{project.data.problem}</p>
                    <h4>Solution</h4>
                    <p>{project.data.solution}</p>
                    <p>
                      Technologies: {list(project.data.technologies).join(", ")}
                    </p>
                    <p>Team: {list(project.data.team).join(", ")}</p>
                    {["github", "demoUrl", "researchUrl"].map((field) => (
                      <External
                        key={field}
                        href={project.data[field]}
                        className="pp-text-link"
                      >
                        {field} <ArrowUpRight size={15} />
                      </External>
                    ))}
                  </details>
                  <form
                    className="pp-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const values = Object.fromEntries(
                        new FormData(event.currentTarget),
                      );
                      void save(`/api/admin/projects/${project.id}`, values);
                    }}
                  >
                    <label className="field">
                      Decision
                      <select
                        name="status"
                        aria-label="Decision"
                        defaultValue={project.status}
                      >
                        <option value="pending">Pending review</option>
                        <option value="approved">Approve and publish</option>
                        <option value="rejected">Reject and unpublish</option>
                      </select>
                    </label>
                    <label className="field">
                      Review note
                      <textarea
                        name="note"
                        defaultValue={project.review_note}
                        maxLength={3000}
                      />
                    </label>
                    <button className="button button-secondary" disabled={busy}>
                      Save project review
                    </button>
                  </form>
                </article>
              ))}
            </>
          )}
          {panel === "Points & levels" && (
            <>
              <p className="muted">
                Record a verified contribution with supporting evidence.
                Corrections create a separate negative transaction; the original
                award stays visible.
              </p>
              <form className="pp-form workflow-record" onSubmit={award}>
                <h3>Award verified XP</h3>
                <div className="pp-form-row">
                  <label className="field">
                    Member
                    <select name="userId" aria-label="Member" required>
                      <option value="">Choose a student</option>
                      {members
                        .filter((member) => member.role === "student")
                        .map((member) => (
                          <option value={member.id} key={member.id}>
                            {member.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="field">
                    Category
                    <select name="category" aria-label="Category">
                      {data.categories.map((value: string) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="pp-form-row">
                  <label className="field">
                    Points
                    <input
                      type="number"
                      name="points"
                      min={1}
                      max={1000}
                      step={1}
                      required
                    />
                  </label>
                  <label className="field">
                    Evidence URL
                    <input
                      type="url"
                      pattern="https://.*"
                      name="evidenceUrl"
                      required
                      maxLength={2000}
                    />
                  </label>
                </div>
                <label className="field">
                  Verification reason
                  <textarea
                    name="reason"
                    minLength={10}
                    maxLength={1000}
                    required
                  />
                </label>
                <button className="button button-primary" disabled={busy}>
                  Record verified award
                </button>
              </form>
              <form
                className="pp-form workflow-record"
                onSubmit={(event) => {
                  event.preventDefault();
                  const values = new FormData(event.currentTarget);
                  void save("/api/admin/gamification", {
                    thresholds: data.levels.map((_: any, index: number) =>
                      Number(values.get(`level-${index}`)),
                    ),
                  });
                }}
              >
                <h3>Progression thresholds</h3>
                <div className="workflow-levels">
                  {data.levels.map((level: any, index: number) => (
                    <label className="field" key={level.name}>
                      {level.name}
                      <input
                        type="number"
                        name={`level-${index}`}
                        defaultValue={level.threshold}
                        min={0}
                        max={1000000}
                        required
                        readOnly={index === 0}
                      />
                    </label>
                  ))}
                </div>
                <button className="button button-secondary" disabled={busy}>
                  Save XP thresholds
                </button>
              </form>
              <h3>Award and correction ledger</h3>
              {data.entries.map((entry: any) => (
                <article className="workflow-record" key={entry.id}>
                  <div className="workflow-row">
                    <strong>
                      {entry.member} · {entry.delta > 0 ? "+" : ""}
                      {entry.delta} XP
                    </strong>
                    <span className="badge">{entry.category}</span>
                  </div>
                  <p>{entry.reason}</p>
                  <small>
                    {readableDate(entry.created_at)} · {entry.source}
                  </small>
                  {entry.evidence_url && (
                    <External
                      href={entry.evidence_url}
                      className="pp-text-link"
                    >
                      View evidence <ArrowUpRight size={15} />
                    </External>
                  )}
                  {entry.delta > 0 && (
                    <button
                      className="pp-text-link"
                      disabled={busy}
                      onClick={() =>
                        setReverseId(reverseId === entry.id ? "" : entry.id)
                      }
                    >
                      Correct this award
                    </button>
                  )}
                  {reverseId === entry.id && (
                    <form
                      className="pp-form"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const values = Object.fromEntries(
                          new FormData(event.currentTarget),
                        );
                        if (
                          await save(
                            `/api/admin/points/${entry.id}/reverse`,
                            values,
                            "POST",
                          )
                        )
                          setReverseId("");
                      }}
                    >
                      <label className="field">
                        Why is this award being reversed?
                        <textarea
                          name="reason"
                          required
                          minLength={10}
                          maxLength={1000}
                        />
                      </label>
                      <button
                        disabled={busy}
                        className="button button-secondary"
                      >
                        Record reversal
                      </button>
                    </form>
                  )}
                </article>
              ))}
              {!data.entries.length && (
                <p className="muted">No awards recorded.</p>
              )}
            </>
          )}
          {panel === "Audit log" && (
            <>
              {data.entries.map((entry: any) => (
                <article className="workflow-record" key={entry.id}>
                  <strong>{entry.action.replaceAll("_", " ")}</strong>
                  <p>
                    {entry.actor || "System"} ·{" "}
                    {readableDate(entry.created_at, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <code>{entry.target}</code>
                </article>
              ))}
              {!data.entries.length && (
                <p>No administrative actions recorded.</p>
              )}
            </>
          )}
          {panel === "Reports" && (
            <>
              {data.reports.map((report: any) => (
                <article className="workflow-record" key={report.id}>
                  <span className="badge">{report.status}</span>
                  <h3>{report.title}</h3>
                  <p>{report.reason}</p>
                  <details>
                    <summary>Read discussion</summary>
                    <p>{report.body}</p>
                    <Link to="/community" className="pp-text-link">
                      Open community
                    </Link>
                  </details>
                  <form
                    className="pp-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void save(
                        `/api/admin/reports/${report.id}`,
                        Object.fromEntries(new FormData(event.currentTarget)),
                      );
                    }}
                  >
                    <label className="field">
                      Resolution
                      <select name="status" defaultValue={report.status}>
                        {["open", "resolved", "dismissed"].map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </label>
                    <button className="button button-secondary" disabled={busy}>
                      Save report status
                    </button>
                  </form>
                </article>
              ))}
              {!data.reports.length && <Empty title="No reports to review" />}
            </>
          )}
          {["Audit log", "Points & levels"].includes(panel) && (
            <div className="workflow-row">
              <button
                className="button button-secondary"
                disabled={page === 1 || busy}
                onClick={() => setPage(page - 1)}
              >
                Previous records
              </button>
              <span>Page {page}</span>
              <button
                className="button button-secondary"
                disabled={data.entries.length < 100 || busy}
                onClick={() => setPage(page + 1)}
              >
                Next records
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
