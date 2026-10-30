import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  Command,
  Menu,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  X,
  Github,
  ExternalLink,
} from "lucide-react";
import Home from "./Home";
import { api } from "./api";
import { PlatformContext } from "./context";
import { loadPlatformPages } from "./loadPlatformPages";
const PlatformPages = lazy(loadPlatformPages);
const emptyContent = {
  events: [],
  projects: [],
  announcements: [],
  missions: [],
  resources: [],
  tools: [],
  news: [],
  gallery: [],
  team: [],
};
const nav = [
  ["Discover", "/about"],
  ["Events", "/events"],
  ["Projects", "/projects"],
  ["Learn", "/learn"],
  ["PromptVerse", "/promptverse"],
];
const allLinks = [
  ...nav,
  ["Community", "/community"],
  ["Leaderboard", "/leaderboard"],
  ["Career roadmaps", "/roadmaps"],
  ["AI tools", "/tools"],
  ["Announcements", "/announcements"],
  ["News & research", "/news"],
  ["Gallery", "/gallery"],
  ["Recruitment", "/recruitment"],
  ["Playground", "/playground"],
];
const navigationGroups = [
  {
    title: "Find your people",
    links: [
      ["Discover", "/about"],
      ["Events", "/events"],
      ["Community", "/community"],
      ["Gallery", "/gallery"],
      ["Recruitment", "/recruitment"],
    ],
  },
  {
    title: "Follow your curiosity",
    links: [
      ["Learn", "/learn"],
      ["Career roadmaps", "/roadmaps"],
      ["AI tools", "/tools"],
      ["News & research", "/news"],
      ["Announcements", "/announcements"],
    ],
  },
  {
    title: "Make your next move",
    links: [
      ["Projects", "/projects"],
      ["PromptVerse", "/promptverse"],
      ["Leaderboard", "/leaderboard"],
      ["Playground", "/playground"],
      ["My space", "/profile"],
    ],
  },
];

const footerGroups = [
  {
    title: "Explore",
    links: [
      ["About PRISM AI", "/about"],
      ["Events & workshops", "/events"],
      ["The project lab", "/projects"],
      ["PromptVerse", "/promptverse"],
      ["Digital gallery", "/gallery"],
    ],
  },
  {
    title: "Keep growing",
    links: [
      ["Knowledge hub", "/learn"],
      ["Career roadmaps", "/roadmaps"],
      ["AI tools", "/tools"],
      ["News & research", "/news"],
      ["AI playground", "/playground"],
    ],
  },
  {
    title: "Find your people",
    links: [
      ["Community", "/community"],
      ["Leaderboard", "/leaderboard"],
      ["Join the team", "/recruitment"],
      ["Announcements", "/announcements"],
    ],
  },
];

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link
      to="/"
      className={`brand ${footer ? "brand-footer" : ""}`}
      aria-label="PRISM AI home"
    >
      <span className="brand-image">
        <img
          src="/brand/prism-wordmark.webp"
          alt="PRISM AI — Connecting Intelligence, Illuminating Innovation"
          width="360"
          height="108"
        />
      </span>
    </Link>
  );
}
function Modal({
  title,
  onClose,
  children,
  className = "",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const last = document.activeElement as HTMLElement;
    ref.current?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
      last?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="modal-header">
        <span className="eyebrow">{title}</span>
        <button
          onClick={onClose}
          className="icon-button"
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function AuthModal({
  onClose,
  onSuccess,
  initialMode,
}: {
  onClose: () => void;
  onSuccess: () => Promise<void>;
  initialMode: "register" | "login";
}) {
  const [mode, setMode] = useState<"register" | "login">(initialMode);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setPending(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      await api(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      await onSuccess();
      onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Modal title="YOUR NEXT CHAPTER" onClose={onClose}>
      <div className="modal-emblem">
        <Sparkles size={26} />
      </div>
      <h2>
        {mode === "register"
          ? "Curiosity looks good on you."
          : "Welcome back, explorer."}
      </h2>
      <p className="muted">
        {mode === "register"
          ? "Create your PRISM AI account. Start learning, building, and finding your people."
          : "Your ideas, missions, and community are right here."}
      </p>
      <div className="auth-tabs">
        <button
          className={mode === "register" ? "active" : ""}
          onClick={() => {
            setMode("register");
            setError("");
          }}
        >
          Create account
        </button>
        <button
          className={mode === "login" ? "active" : ""}
          onClick={() => {
            setMode("login");
            setError("");
          }}
        >
          Sign in
        </button>
      </div>
      <form onSubmit={submit}>
        {mode === "register" && (
          <label className="field">
            Your name
            <input
              className="input"
              name="name"
              placeholder="What should we call you?"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
            />
          </label>
        )}
        <label className="field">
          Email address
          <input
            className="input"
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label className="field">
          Password
          <input
            className="input"
            type="password"
            name="password"
            placeholder={
              mode === "register" ? "At least 12 characters" : "Your password"
            }
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
            required
            minLength={mode === "register" ? 12 : 1}
            maxLength={256}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-primary full-width" disabled={pending}>
          {pending
            ? "One moment…"
            : mode === "register"
              ? "Let’s explore"
              : "Sign in"}{" "}
          {!pending && <ArrowUpRight size={17} />}
        </button>
        <p className="form-note">
          Your profile stays private. Your display name appears with your
          community contributions and leaderboard points.
        </p>
      </form>
    </Modal>
  );
}
function SearchModal({
  onClose,
  content,
}: {
  onClose: () => void;
  content: any;
}) {
  const [query, setQuery] = useState("");
  const entries = [
    ...allLinks.map(([title, url]) => ({ title, url, type: "Explore" })),
    ...["events", "projects"].flatMap((type) =>
      (content[type] || []).map((item: any) => ({
        title: item.title,
        url: `/${type}/${item.id}`,
        type,
      })),
    ),
  ];
  const filtered = entries
    .filter((x) => x.title.toLowerCase().includes(query.toLowerCase()))
    .slice(0, query ? 16 : 8);
  return (
    <Modal
      title="FOLLOW YOUR CURIOSITY"
      onClose={onClose}
      className="search-modal"
    >
      <label className="search-input">
        <Search size={21} />
        <input
          autoFocus
          placeholder="Events, projects, something new…"
          aria-label="Search the platform"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <kbd>ESC</kbd>
      </label>
      <div className="search-results">
        {filtered.map((item) => (
          <Link key={item.url} to={item.url} onClick={onClose}>
            <div>
              <span>{item.type}</span>
              <strong>{item.title}</strong>
            </div>
            <ArrowUpRight size={19} />
          </Link>
        ))}
        {!filtered.length && (
          <p className="muted">
            No matches. Try “events”, “AI”, or “community”.
          </p>
        )}
      </div>
      <p className="form-note">
        Discover a new direction. <Command size={11} /> K to open search.
      </p>
    </Modal>
  );
}
function SubscribeModal({
  onClose,
  notify,
}: {
  onClose: () => void;
  notify: (s: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [receipt, setReceipt] = useState("");
  const categories = [
    "Events",
    "Registration openings",
    "Competition deadlines",
    "Results",
    "AI Tools",
    "Opportunities",
    "PromptVerse",
  ];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await api("/api/subscribe", {
        method: "POST",
        body: JSON.stringify({
          email: data.get("email"),
          categories: data.getAll("categories"),
        }),
      });
      setReceipt(result.message);
      setDone(true);
      notify("Request received.");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Modal title="STAY IN THE ORBIT" onClose={onClose}>
      <div className="modal-emblem">{done ? <Check /> : <Bell />}</div>
      <h2>
        {done ? "Thanks for your interest." : "Good things. In your orbit."}
      </h2>
      {done ? (
        <>
          <p className="muted">{receipt}</p>
          <button
            className="button button-primary full-width"
            onClick={onClose}
          >
            Keep exploring <ArrowRight size={17} />
          </button>
        </>
      ) : (
        <>
          <p className="muted">Choose what sparks your curiosity.</p>
          <form onSubmit={submit}>
            <label className="field">
              Email address
              <input
                className="input"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </label>
            <fieldset className="checkbox-grid">
              <legend>I’m interested in</legend>
              {categories.map((c, i) => (
                <label key={c}>
                  <input
                    name="categories"
                    type="checkbox"
                    value={c}
                    defaultChecked={i === 0 || i === 6}
                  />
                  {c}
                </label>
              ))}
            </fieldset>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button button-primary full-width"
              disabled={pending}
            >
              {pending ? "Saving…" : "Save my preferences"}
              <ArrowUpRight size={17} />
            </button>
            <p className="form-note">
              Preferences are saved in this platform. Email and push delivery
              require the club’s messaging service to be connected.
            </p>
          </form>
        </>
      )}
    </Modal>
  );
}
function Chat({ close }: { close: () => void }) {
  const panelRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      cancelAnimationFrame(frame);
      requestAnimationFrame(() =>
        document.querySelector<HTMLButtonElement>('.chat-launcher')?.focus());
    };
  }, [close]);
  const [messages, setMessages] = useState([
    {
      role: "guide",
      body: "Hey, curious mind. I’m the PRISM club guide. I can help you find events, learning resources, and your way into the community.",
    },
  ]);
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  async function send(message: string) {
    if (!message.trim() || pending) return;
    setValue("");
    setPending(true);
    setMessages((m) => [...m, { role: "you", body: message }]);
    try {
      const data = await api("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setMessages((m) => [...m, { role: "guide", body: data.reply }]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: "guide", body: e.message }]);
    } finally {
      setPending(false);
    }
  }
  return (
    <section ref={panelRef} className="chat-panel" role="dialog" aria-label="PRISM club guide">
      <div className="chat-heading">
        <div className="chat-icon">
          <Sparkles size={18} />
        </div>
        <div>
          <strong>Your PRISM guide</strong>
          <span>
            <i /> Here to help you explore
          </span>
        </div>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Close club guide"
        >
          <X size={18} />
        </button>
      </div>
      <div className="chat-messages" role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div className={`chat-message ${m.role}`} key={i}>
            {m.body.split(/(\/[a-z]+(?:\/[a-z0-9-]+)?)/g).map((part, n) =>
              /^\/[a-z]/.test(part) ? (
                <Link key={n} to={part} onClick={close}>
                  {part}
                </Link>
              ) : (
                part
              ),
            )}
          </div>
        ))}
        {pending && (
          <span className="chat-thinking">Finding your next direction…</span>
        )}
        <div ref={end} />
      </div>
      {messages.length === 1 && (
        <div className="chat-suggestions">
          {["Upcoming events", "How can I join?", "What is PromptVerse?"].map(
            (q) => (
              <button key={q} onClick={() => send(q)}>
                {q} <ArrowUpRight size={12} />
              </button>
            ),
          )}
        </div>
      )}
      <form
        className="chat-compose"
        onSubmit={(e) => {
          e.preventDefault();
          send(value);
        }}
      >
        <input
          ref={inputRef}
          aria-label="Message the club guide"
          placeholder="Where should we begin?"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={1000}
        />
        <button aria-label="Send message" disabled={pending || !value.trim()}>
          <Send size={17} />
        </button>
      </form>
      <p className="chat-disclosure">
        A club information guide. Uses curated answers, not generative AI.
      </p>
    </section>
  );
}
class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    console.error("[PRISM render error]", {
      path: window.location.pathname,
      message: error.message,
      componentStack: info.componentStack,
    });
  }
  render() {
    return this.state.error ? (
      <div className="error-screen">
        <h1>A small detour.</h1>
        <p>Something unexpected happened. Reload to reconnect with PRISM AI.</p>
        <button
          className="button button-primary"
          onClick={() => window.location.reload()}
        >
          Reload the platform
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function Platform() {
  const [content, setContent] = useState<any>(emptyContent);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [auth, setAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [search, setSearch] = useState(false);
  const [subscribe, setSubscribe] = useState(false);
  const [chat, setChat] = useState(false);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState("");
  const location = useLocation();
  const openDialog = useCallback((type: "auth" | "search" | "subscribe") => {
    if (type === "auth") setAuthMode("register");
    setAuth(type === "auth");
    setSearch(type === "search");
    setSubscribe(type === "subscribe");
    setMenu(false);
    setChat(false);
  }, []);
  const notify = useCallback((s: string) => setToast(s), []);
  const refreshUser = useCallback(async () => {
    const data = await api("/api/session");
    setUser(data.user);
  }, []);
  const refreshContent = useCallback(async () => {
    const data = await api("/api/content");
    setContent({
      ...data,
      clockOffset: Date.parse(data.serverTime) - Date.now() || 0,
    });
    setLoadError("");
  }, []);
  useEffect(() => {
    Promise.all([refreshContent(), refreshUser()])
      .catch((e: any) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [refreshContent, refreshUser]);
  useEffect(() => {
    const refreshVisible = () => {
      if (!document.hidden) void refreshContent().catch(() => {});
    };
    const timer = window.setInterval(refreshVisible, 60000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [refreshContent]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 5500);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, behavior: "instant" });
    setMenu(false);
    api("/api/analytics", {
      method: "POST",
      body: JSON.stringify({ path: location.pathname }),
    }).catch(() => {});
  }, [location.pathname]);
  useEffect(() => {
    const detail = /^\/(events|projects)\/([^/]+)$/.exec(location.pathname);
    const record = detail
      ? content[detail[1]]?.find((item: any) => item.id === detail[2])
      : null;
    const page =
      record?.title ||
      [
        ...allLinks,
        ["Your space", "/profile"],
        ["Administration", "/admin"],
        ["Submit a project", "/projects/submit"],
      ].find(([, path]) => path === location.pathname)?.[0];
    const title =
      location.pathname === "/"
        ? "PRISM AI — Stay curious. Build what’s next."
        : `${page || "Page not found"} — PRISM AI`;
    const description =
      record?.description ||
      (page
        ? `Explore ${page.toLowerCase()} with PRISM AI, the artificial intelligence community at RNSIT, Bengaluru.`
        : "Explore artificial intelligence with PRISM AI at RNSIT. Explore. Innovate. Impact.");
    document.title = title;
    for (const [selector, attribute, value] of [
      ['meta[name="description"]', "content", description],
      ['meta[property="og:title"]', "content", title],
      ['meta[property="og:description"]', "content", description],
      [
        'meta[property="og:url"]',
        "content",
        window.location.origin + location.pathname,
      ],
      [
        'link[rel="canonical"]',
        "href",
        window.location.origin + location.pathname,
      ],
    ]) {
      document.querySelector(selector)?.setAttribute(attribute, value);
    }
  }, [location.pathname, content]);
  useEffect(() => {
    if (loading || !location.hash) return;
    const frame = requestAnimationFrame(() => {
      const id = decodeURIComponent(location.hash.slice(1));
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "instant", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [loading, location.hash, location.pathname]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) openDialog("search");
      }
      if (e.key === "Escape") {
        setMenu(false);
        setChat(false);
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [openDialog]);
  return (
    <PlatformContext.Provider
      value={{
        content,
        user,
        refreshUser,
        refreshContent,
        openAuth: () => openDialog("auth"),
        openSignIn: () => { openDialog("auth"); setAuthMode("login"); },
        notify,
      }}
    >
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="topbar">
        <span className="topbar-star">✳</span>
        <span>A new spectrum of possibilities.</span>
        <Link to="/announcements">
          Welcome to PRISM AI <ArrowUpRight size={12} />
        </Link>
        {content.demo && (
          <span className="preview-label">PLATFORM PREVIEW</span>
        )}
      </div>
      <header className="site-header">
        <div className="container header-inner">
          <Brand />
          <div className="header-pill-island">
            <nav className="desktop-nav" aria-label="Main navigation">
              {nav.map(([title, to]) => (
                <NavLink key={to} to={to}>
                  {title}
                  {title === "PromptVerse" && (
                    <span className="nav-spark">✧</span>
                  )}
                </NavLink>
              ))}
            </nav>
            <div className="header-actions">
              <button
                className="icon-button search-trigger"
                onClick={() => openDialog("search")}
                aria-label="Search PRISM AI"
              >
                <Search size={16} />
              </button>
              {user ? (
                <Link className="button nav-join" to="/profile" aria-label="My space">
                  <span className="user-initial">{user.name.slice(0, 1)}</span>
                  <span className="nav-join-full">My space</span>
                  <span className="nav-join-short" aria-hidden="true">
                    Space
                  </span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <button
                  className="button nav-join"
                  onClick={() => openDialog("auth")}
                  aria-label="Join the community"
                >
                  <span className="nav-join-full">Join the community</span>
                  <span className="nav-join-short" aria-hidden="true">
                    Join
                  </span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              )}
              <button
                className="icon-button menu-trigger"
                aria-label={menu ? "Close menu" : "Open menu"}
                aria-expanded={menu}
                onClick={() => {
                  setChat(false);
                  setMenu(!menu);
                }}
              >
                {menu ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>
        {menu && (
          <Modal
            title="EXPLORE YOUR PRISM"
            className="navigation-dialog"
            onClose={() => setMenu(false)}
          >
            <div className="navigation-welcome">
              <h2>Explore PRISM AI</h2>
              <button
                className="navigation-search"
                onClick={() => {
                  setMenu(false);
                  openDialog("search");
                }}
              >
                <Search size={18} />
                <span>Find something good</span>
                <kbd>⌘ / Ctrl K</kbd>
              </button>
            </div>
            <nav className="explore-navigation" aria-label="Explore navigation">
              {navigationGroups.map((group) => (
                <div className="navigation-group" key={group.title}>
                  <h3>{group.title}</h3>
                  {group.links.map(([title, to]) => (
                    <NavLink to={to} key={to} onClick={() => setMenu(false)}>
                      {title}
                      <ArrowUpRight size={16} />
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>
            <nav
              className="mobile-explore-navigation"
              aria-label="Explore navigation"
            >
              {navigationGroups.map((group) => (
                <details key={group.title}>
                  <summary>
                    {group.title} <ChevronDown size={18} aria-hidden="true" />
                  </summary>
                  <div className="mobile-menu-links">
                    {group.links.map(([title, to]) => (
                      <NavLink key={to} to={to} onClick={() => setMenu(false)}>
                        {title}
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </NavLink>
                    ))}
                  </div>
                </details>
              ))}
            </nav>
            <button
              className="button button-secondary mobile-guide"
              onClick={() => {
                setMenu(false);
                setChat(true);
              }}
            >
              <Sparkles size={18} /> Ask PRISM — club guide
            </button>
          </Modal>
        )}
      </header>
      <main id="main-content" tabIndex={-1}>
        {loading && location.pathname !== "/" ? (
          <div className="page-loader">
            <div className="loader-prism" />
            <p>Opening a world of possibilities…</p>
          </div>
        ) : loadError ? (
          <div className="error-screen">
            <h1>Let’s reconnect.</h1>
            <p>
              The platform couldn’t reach its server. Please try again in a
              moment.
            </p>
            <p className="muted">{loadError}</p>
            <button
              className="button button-primary"
              onClick={() => {
                setLoading(true);
                Promise.all([refreshContent(), refreshUser()])
                  .catch((e: any) => setLoadError(e.message))
                  .finally(() => setLoading(false));
              }}
            >
              Try again <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="page-loader">
                <div className="loader-prism" />
                <p>Following your curiosity…</p>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route
                path="/*"
                element={
                  <>
                    <div className="inner-page-topline container">
                      {content.demo && (
                        <span>
                          <span /> PLATFORM PREVIEW · Sample events and
                          projects. Real actions are saved.
                        </span>
                      )}
                    </div>
                    <PlatformPages />
                  </>
                }
              />
            </Routes>
          </Suspense>
        )}
      </main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-about">
              <Brand footer />
              <p>
                Connecting intelligence.
                <br />
                Illuminating innovation.
              </p>
              <div className="footer-institution">
                <img
                  src="/brand/rnsit.webp"
                  width="30"
                  height="31"
                  alt="RNSIT crest"
                />
                <span>
                  RNS Institute of Technology
                  <br />
                  <small>Bengaluru, India</small>
                </span>
              </div>
            </div>
            <div className="footer-links">
              {footerGroups.map((group) => (
                <div key={group.title}>
                  <h3>{group.title.toUpperCase()}</h3>
                  {group.links.map(([title, to]) => (
                    <Link key={to} to={to}>
                      {title}
                    </Link>
                  ))}
                  {group.title === "Find your people" && (
                    <button onClick={() => openDialog("subscribe")}>
                      Stay in the loop <ArrowUpRight size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="mobile-footer-links" aria-label="Footer navigation">
              {footerGroups.map((group) => (
                <details key={group.title}>
                  <summary>
                    {group.title}
                    <ChevronDown size={18} aria-hidden="true" />
                  </summary>
                  <div>
                    {group.links.map(([title, to]) => (
                      <Link key={to} to={to}>
                        {title}
                      </Link>
                    ))}
                    {group.title === "Find your people" && (
                      <button onClick={() => openDialog("subscribe")}>
                        Stay in the loop <ArrowUpRight size={14} />
                      </button>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
          <div className="footer-bottom">
            <p>
              © {new Date().getFullYear()} PRISM AI · RNSIT. Built with
              curiosity.
            </p>
            <div>
              <a
                href="https://www.rnsit.ac.in/"
                target="_blank"
                rel="noreferrer"
              >
                RNSIT <ExternalLink size={11} />
              </a>
              <span>EXPLORE. INNOVATE. IMPACT.</span>
            </div>
          </div>
          {content.socials?.length > 0 && (
            <div className="social-note">
              {content.socials.map((social: any) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {social.title} ↗{" "}
                </a>
              ))}
            </div>
          )}
        </div>
      </footer>
      {!chat && (
        <button
          className="chat-launcher"
          onClick={() => (setMenu(false), setChat(true))}
          aria-label="Ask PRISM — open club guide"
        >
          <Sparkles size={22} />
          <span>Ask PRISM</span>
          <i />
        </button>
      )}
      {chat && <Chat close={() => setChat(false)} />}
      {auth && (
        <AuthModal initialMode={authMode} onClose={() => setAuth(false)} onSuccess={refreshUser} />
      )}
      {search && (
        <SearchModal onClose={() => setSearch(false)} content={content} />
      )}
      {subscribe && (
        <SubscribeModal onClose={() => setSubscribe(false)} notify={notify} />
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          <span>{toast}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </PlatformContext.Provider>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <Platform />
    </ErrorBoundary>
  );
}
