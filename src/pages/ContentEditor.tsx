import { useRef, useState } from "react";
import { Plus, Save, Trash2, X } from "lucide-react";

type Field = {
  key: string;
  label: string;
  type?:
    | "text"
    | "textarea"
    | "url"
    | "number"
    | "date"
    | "datetime-local"
    | "checkbox"
    | "lines"
    | "select";
  options?: string[];
  min?: number;
  max?: number;
  required?: boolean;
  help?: string;
};
const f = (
  key: string,
  label: string,
  type: Field["type"] = "text",
  extra: Partial<Field> = {},
): Field => ({ key, label, type, ...extra });
const schemas: Record<string, Field[]> = {
  events: [
    f("startsAt", "Starts at", "datetime-local", { required: true }),
    f("endsAt", "Ends at", "datetime-local", { required: true }),
    f("registrationDeadline", "Registration closes", "datetime-local"),
    f("venue", "Venue"),
    f("timezone", "Event display timezone", "text", {
      help: "IANA timezone, for example Asia/Kolkata. The pickers use your device timezone shown above.",
    }),
    f("status", "Event status", "select", {
      options: ["upcoming", "ongoing", "past", "cancelled", "completed"],
    }),
    f("capacity", "Capacity", "number", { min: 1, max: 100000 }),
    f("registrationOpen", "Registration open", "checkbox"),
    f("requirements", "What to bring", "lines"),
    f("featured", "Featured event", "checkbox"),
    f("time", "Display time"),
    f("results", "Results summary", "textarea"),
    f("winners", "Winners", "lines"),
  ],
  projects: [
    f("status", "Project status", "select", {
      options: ["Concept", "In Progress", "Completed"],
    }),
    f("problem", "Problem statement", "textarea"),
    f("solution", "Solution", "textarea"),
    f("technologies", "Technologies", "lines"),
    f("team", "Team members", "lines"),
    f("github", "GitHub repository", "url"),
    f("demoUrl", "Live demo", "url"),
    f("researchUrl", "Research paper", "url"),
    f("patent", "Patent information"),
    f("futureScope", "Future scope", "textarea"),
  ],
  missions: [
    f("deadline", "Submission deadline", "datetime-local", { required: true }),
    f("status", "Mission status", "select", { options: ["active", "closed"] }),
    f("maxPoints", "Maximum XP", "number", { min: 0, max: 1000 }),
    f("difficulty", "Difficulty"),
    f("instructions", "Mission instructions", "lines"),
    f("allowedTools", "Allowed AI tools", "lines"),
    f("judging", "Judging criteria", "lines"),
    f("prizes", "Recognition"),
  ],
  announcements: [
    f("date", "Announcement date", "date"),
    f("pinned", "Pin announcement", "checkbox"),
  ],
  resources: [
    f("url", "Resource URL", "url"),
    f("type", "Resource type", "select", {
      options: [
        "Documentation",
        "Course",
        "Tutorial",
        "Collection",
        "Dataset",
        "Research paper",
        "Repository",
        "roadmap",
      ],
    }),
    f("level", "Experience level", "select", {
      options: ["Beginner", "Intermediate", "Advanced", "All levels"],
    }),
  ],
  tools: [
    f("url", "Official website", "url"),
    f("week", "Spotlight label"),
    f("featured", "Featured tool", "checkbox"),
    f("howTo", "How to use it", "lines"),
    f("useCases", "Use cases", "lines"),
    f("example", "Example", "textarea"),
    f("tutorial", "Tutorial URL", "url"),
  ],
  news: [
    f("url", "Source URL", "url"),
    f("source", "Source name"),
    f("date", "Publication date", "date"),
  ],
  gallery: [
    f("image", "Image URL", "text", {
      help: "An HTTPS image URL or a local /path.",
    }),
    f("alt", "Image description"),
  ],
  team: [
    f("name", "Name"),
    f("role", "Role"),
    f("bio", "Biography", "textarea"),
    f("linkedin", "LinkedIn profile", "url"),
  ],
  impact: [
    f("value", "Metric value", "number", { min: 0 }),
    f("suffix", "Suffix"),
    f("verified", "Verified achievement", "checkbox"),
    f("sourceUrl", "Evidence URL", "url", {
      help: "Required for a verified achievement.",
    }),
  ],
  socials: [f("url", "Social profile URL", "url")],
};
const dates = [
  "startsAt",
  "endsAt",
  "deadline",
  "registrationDeadline",
  "publishAt",
  "expiresAt",
];
function localDate(value: unknown) {
  if (!value) return "";
  const date = new Date(String(value));
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
const repeaters: Record<
  string,
  { key: string; title: string; columns: Field[] }[]
> = {
  events: [
    {
      key: "speakers",
      title: "Speakers",
      columns: [f("name", "Name"), f("role", "Role")],
    },
    {
      key: "schedule",
      title: "Schedule",
      columns: [f("time", "Time"), f("title", "Session")],
    },
  ],
};
export default function ContentEditor({
  collection,
  edit,
  busy,
  error,
  onSave,
  onCancel,
}: {
  collection: string;
  edit: any;
  busy: boolean;
  error: string;
  onSave: (body: any) => Promise<void>;
  onCancel: () => void;
}) {
  const schema = schemas[collection] || [];
  const formRef = useRef<HTMLFormElement>(null);
  const [validation, setValidation] = useState("");
  const [invalid, setInvalid] = useState("");
  const [values, setValues] = useState<Record<string, any>>(() => {
    const result = {
      ...edit,
      publicationStatus:
        edit.publicationStatus || (edit.id ? "published" : "draft"),
    };
    for (const key of dates) result[key] = localDate(result[key]);
    for (const field of schema)
      if (field.type === "lines")
        result[field.key] = Array.isArray(edit[field.key])
          ? edit[field.key].join("\n")
          : String(edit[field.key] || "");
    return result;
  });
  function update(key: string, value: any) {
    setValues((v) => ({ ...v, [key]: value }));
    setValidation("");
    setInvalid("");
  }
  function fail(key: string, message: string) {
    setInvalid(key);
    setValidation(message);
    formRef.current?.querySelector<HTMLElement>(`[name="${key}"]`)?.focus();
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setValidation("");
    setInvalid("");
    const body = { ...values };
    for (const key of dates) {
      if (!values[key]) {
        body[key] = "";
        continue;
      }
      const parsed = new Date(values[key]);
      if (
        !Number.isFinite(parsed.getTime()) ||
        localDate(parsed.toISOString()) !== values[key]
      )
        return fail(
          key,
          "Choose a valid date and time. This time may not exist during a daylight-saving change.",
        );
      body[key] =
        values[key] === localDate(edit[key]) && edit[key]
          ? edit[key]
          : parsed.toISOString();
    }
    if (
      body.startsAt &&
      body.endsAt &&
      Date.parse(body.endsAt) <= Date.parse(body.startsAt)
    )
      return fail("endsAt", "The event must end after it starts.");
    if (
      body.registrationDeadline &&
      body.startsAt &&
      Date.parse(body.registrationDeadline) > Date.parse(body.startsAt)
    )
      return fail(
        "registrationDeadline",
        "Registration must close at or before the event starts.",
      );
    if (
      body.publishAt &&
      body.expiresAt &&
      Date.parse(body.expiresAt) <= Date.parse(body.publishAt)
    )
      return fail(
        "expiresAt",
        "Choose an expiration after the publication time.",
      );
    if (body.verified && !body.sourceUrl)
      return fail(
        "sourceUrl",
        "Add an HTTPS evidence link before marking an achievement verified.",
      );
    if (body.timezone) {
      try {
        new Intl.DateTimeFormat("en", { timeZone: body.timezone });
      } catch {
        return fail("timezone", "Use a valid timezone, such as Asia/Kolkata.");
      }
    }
    for (const field of schema) {
      if (field.type === "lines")
        body[field.key] = String(values[field.key] || "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
      if (
        field.type === "number" &&
        values[field.key] !== "" &&
        values[field.key] !== undefined
      )
        body[field.key] = Number(values[field.key]);
    }
    await onSave(body);
  }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  function input(field: Field) {
    const id = `cms-${field.key}`,
      value = values[field.key] ?? "";
    const props = {
      id,
      name: field.key,
      "aria-label": field.label,
      required: field.required,
      minLength:
        field.required &&
        !["number", "datetime-local"].includes(field.type || "")
          ? 2
          : undefined,
      "aria-invalid": invalid === field.key || undefined,
      "aria-describedby": field.help ? `${id}-help` : undefined,
    };
    if (field.type === "checkbox")
      return (
        <label className="cms-switch" key={field.key}>
          <input
            id={id}
            type="checkbox"
            role="switch"
            checked={Boolean(value)}
            onChange={(e) => update(field.key, e.target.checked)}
          />
          <span>{field.label}</span>
        </label>
      );
    return (
      <label
        className={`field cms-field ${["textarea", "lines"].includes(field.type || "") ? "cms-wide" : ""}`}
        key={field.key}
      >
        <span>
          {field.label}
          {field.required ? " *" : ""}
        </span>
        {field.type === "select" ? (
          <select
            {...props}
            value={value}
            onChange={(e) => update(field.key, e.target.value)}
          >
            <option value="">Choose an option</option>
            {[
              ...new Set([...(field.options || []), ...(value ? [value] : [])]),
            ].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        ) : field.type === "textarea" || field.type === "lines" ? (
          <textarea
            {...props}
            rows={field.type === "lines" ? 3 : 4}
            value={value}
            maxLength={12000}
            onChange={(e) => update(field.key, e.target.value)}
          />
        ) : (
          <input
            {...props}
            type={field.type || "text"}
            value={value}
            min={field.min}
            max={field.max}
            step={field.type === "number" ? 1 : undefined}
            pattern={field.type === "url" ? "https://.*" : undefined}
            title={
              field.type === "url" ? "Use a complete HTTPS URL." : undefined
            }
            onChange={(e) => update(field.key, e.target.value)}
          />
        )}
        {(field.help || field.type === "lines") && (
          <small id={`${id}-help`}>
            {field.help ||
              "One item per line. Each line is saved as a separate item."}
          </small>
        )}
      </label>
    );
  }
  return (
    <form
      ref={formRef}
      className="pp-editor pp-form cms-editor"
      onSubmit={submit}
    >
      <div className="pp-section-heading">
        <div>
          <span className="eyebrow">CONTENT / {collection.toUpperCase()}</span>
          <h2>{edit.id ? "Edit content" : "Create content"}</h2>
          <p className="muted">
            Start with the essentials. New content stays private until you
            publish.
          </p>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Close content editor"
          onClick={onCancel}
        >
          <X size={18} />
        </button>
      </div>
      <fieldset className="pp-admin-fieldset">
        <legend>01 / The essentials</legend>
        <div className="cms-grid">
          {[
            f("title", "Title", "text", { required: true }),
            f("category", "Category", "text", { required: true }),
            f("description", "Description", "textarea", { required: true }),
          ].map(input)}
        </div>
      </fieldset>
      <fieldset className="pp-admin-fieldset">
        <legend>02 / {collection} details</legend>
        <p className="cms-timezone">
          Date and time pickers use {zone}. Times are saved with their timezone
          offset automatically.
        </p>
        <div className="cms-grid">{schema.map(input)}</div>
        {(repeaters[collection] || []).map((group) => (
          <div className="cms-repeater" key={group.key}>
            <h3>{group.title}</h3>
            {(values[group.key] || []).map((row: any, index: number) => (
              <div className="cms-repeater-row" key={index}>
                {group.columns.map((column) => (
                  <label className="field" key={column.key}>
                    {column.label} {index + 1}
                    <input
                      value={row[column.key] || ""}
                      onChange={(e) =>
                        update(
                          group.key,
                          values[group.key].map((r: any, i: number) =>
                            i === index
                              ? { ...r, [column.key]: e.target.value }
                              : r,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Remove ${group.title.toLowerCase()} ${index + 1}`}
                  onClick={() =>
                    update(
                      group.key,
                      values[group.key].filter(
                        (_: any, i: number) => i !== index,
                      ),
                    )
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="button button-secondary"
              onClick={() =>
                update(group.key, [...(values[group.key] || []), {}])
              }
            >
              <Plus size={16} />
              Add {group.title.toLowerCase()}
            </button>
          </div>
        ))}
        {input(f("demo", "Label as demonstration content", "checkbox"))}
      </fieldset>
      <fieldset className="pp-admin-fieldset">
        <legend>03 / Publication</legend>
        <div className="cms-grid">
          {input(
            f("publicationStatus", "Publication", "select", {
              options: ["draft", "published", "archived"],
            }),
          )}
          {input(f("publishAt", "Publish at", "datetime-local"))}
          {input(f("expiresAt", "Expires at", "datetime-local"))}
        </div>
        <p className="cms-timezone">
          Leave dates empty to publish immediately when status is published.
          Drafts and archived items stay private.
        </p>
      </fieldset>
      {(validation || error) && (
        <p className="pp-error" role="alert">
          {validation || error}
        </p>
      )}
      <div className="cms-actions">
        <button className="button button-primary" disabled={busy}>
          <Save size={16} />
          {busy ? "Saving…" : "Save content"}
        </button>
        <button
          className="button button-secondary"
          type="button"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
