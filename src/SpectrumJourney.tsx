import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Code2,
  MessageCircle,
  MoveUpRight,
  Sparkles,
} from "lucide-react";
import SpectrumBeam from "./SpectrumBeam";

const paths = [
  {
    name: "Explore",
    id: "spectrum-explore",
    note: "FOLLOW THE SPARK",
    title: ["Big curiosity.", "Small first steps."],
    copy: "Start with a question, not a qualification. Find friendly roadmaps and resources that turn “I don’t get it” into your first aha! moment.",
    action: "Find my starting point",
    to: "/learn",
    secondary: "Explore career paths",
    secondaryTo: "/roadmaps",
    tag: "ALL LEVELS WELCOME",
    signal: "CURIOSITY → CAPABILITY",
    icon: BookOpen,
    color: "#baa0ff",
    glow: "rgba(145, 57, 244, .17)",
  },
  {
    name: "Innovate",
    id: "spectrum-innovate",
    note: "MAKE THE WHAT-IF REAL",
    title: ["Less someday.", "More made by you."],
    copy: "A wild idea. A messy first draft. Something that actually works. Explore the project lab and put your own spin on what AI can do.",
    action: "Step into the project lab",
    to: "/projects",
    secondary: "Try a PromptVerse mission",
    secondaryTo: "/promptverse",
    tag: "EXPERIMENT. ITERATE. REPEAT.",
    signal: "IMAGINATION → CREATION",
    icon: Code2,
    color: "#81e4ef",
    glow: "rgba(18, 217, 238, .12)",
  },
  {
    name: "Impact",
    id: "spectrum-impact",
    note: "GOOD COMPANY. BIGGER IDEAS.",
    title: ["Your people.", "Your next possibility."],
    copy: "Find a collaborator, ask the question, share the tiny win. The best part of building something new is having people to build it with.",
    action: "Find my community",
    to: "/community",
    secondary: "Meet the PRISM team",
    secondaryTo: "/about",
    tag: "OPEN MINDS. EVERYONE WELCOME.",
    signal: "CONNECTION → POSSIBILITY",
    icon: MessageCircle,
    color: "#f4a0d7",
    glow: "rgba(227, 57, 206, .14)",
  },
];

/** Reading the chapters drives the light, without capturing native scrolling. */
export default function SpectrumJourney() {
  const root = useRef<HTMLElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const chapters = useRef<(HTMLElement | null)[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const progress = useRef(0);
  const active = useRef(0);
  const direction = useRef(0);
  const [selected, setSelected] = useState(0);
  const current = paths[selected];

  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const header = document.querySelector<HTMLElement>(".site-header");
    function syncHeaderHeight() {
      if (!header) return;
      // Follow the actual responsive header, including font loading and zoom.
      // Fixed desktop/mobile offsets leave a visible strip above the sticky tabs.
      section!.style.setProperty(
        "--spectrum-header-height",
        `${header.getBoundingClientRect().height}px`,
      );
    }
    syncHeaderHeight();
    let frame = 0;
    let inView = false;
    let previousScroll = window.scrollY;
    let previousDirection = 0;
    function update() {
      frame = 0;
      if (!inView || !navigation.current) return;
      const readingLine =
        (Math.max(0, navigation.current.getBoundingClientRect().bottom) +
          window.innerHeight) /
        2;
      const centers = chapters.current.map((chapter) => {
        if (!chapter) return 0;
        const box = chapter.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      const span = centers[2] - centers[0];
      const nextProgress =
        span > 0
          ? Math.max(0, Math.min(1, (readingLine - centers[0]) / span))
          : 0;
      let next = 0;
      for (let i = 1; i < centers.length; i++) {
        if (
          Math.abs(centers[i] - readingLine) <
          Math.abs(centers[next] - readingLine)
        )
          next = i;
      }
      progress.current = nextProgress;
      section!.style.setProperty("--spectrum-progress", String(nextProgress));
      section!.style.setProperty(
        "--spectrum-travel",
        `${nextProgress * span}px`,
      );
      if (next !== active.current) {
        active.current = next;
        section!.dataset.activeStep = String(next);
        setSelected(next);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function onScroll() {
      const delta = window.scrollY - previousScroll;
      previousScroll = window.scrollY;
      if (Math.abs(delta) > 0.5) {
        const nextDirection = delta > 0 ? 1 : -1;
        direction.current = nextDirection;
        if (inView && previousDirection !== nextDirection) {
          previousDirection = nextDirection;
          section!.dataset.scrollDirection = nextDirection > 0 ? "down" : "up";
        }
      }
      if (inView) schedule();
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) schedule();
      },
      { rootMargin: "100px 0px" },
    );
    observer.observe(section);
    const resize = new ResizeObserver(() => {
      syncHeaderHeight();
      schedule();
    });
    resize.observe(section);
    if (header) resize.observe(header);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  function navigate(index: number, focus = false) {
    const chapter = chapters.current[index];
    const nav = navigation.current;
    if (!chapter || !nav) return;
    if (focus) buttons.current[index]?.focus({ preventScroll: true });
    const box = chapter.getBoundingClientRect();
    const header = document.querySelector<HTMLElement>(".site-header");
    const top =
      (header?.getBoundingClientRect().height || 88) +
      nav.getBoundingClientRect().height;
    const readingLine = (top + window.innerHeight) / 2;
    const y = window.scrollY + box.top + box.height / 2 - readingLine;
    window.scrollTo({
      top: Math.max(0, y),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <section
      ref={root}
      className="spectrum-story spectrum-journey container"
      id="discover"
      aria-labelledby="story-heading"
      data-active-step={selected}
      data-scroll-direction="still"
      style={
        {
          "--spectrum-color": current.color,
          "--spectrum-glow": current.glow,
        } as React.CSSProperties
      }
    >
      <header className="spectrum-heading">
        <div>
          <p className="eyebrow">
            <span className="spectrum-heading-mark" /> 01 / FIND YOUR FREQUENCY
          </p>
          <h2 id="story-heading">
            One spark.
            <br />
            <span>A whole spectrum.</span>
          </h2>
        </div>
        <div className="spectrum-heading-aside">
          <p>
            There’s more than one way in.
            <br />
            Choose what makes you curious.
          </p>
          <span>
            <ArrowDown size={13} /> THREE DIRECTIONS. ONE CONTINUOUS JOURNEY.
          </span>
        </div>
      </header>
      <nav
        ref={navigation}
        className="spectrum-navigation"
        aria-label="Explore PRISM AI"
      >
        <div className="spectrum-nav-links">
          {paths.map(({ name, id, icon: Icon }, index) => (
            <button
              key={id}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              type="button"
              aria-controls={id}
              aria-current={selected === index ? "step" : undefined}
              tabIndex={selected === index ? 0 : -1}
              onClick={() => navigate(index)}
              onKeyDown={(event) => {
                let next = index;
                if (event.key === "ArrowRight" || event.key === "ArrowDown")
                  next = (index + 1) % paths.length;
                else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
                  next = (index + paths.length - 1) % paths.length;
                else if (event.key === "Home") next = 0;
                else if (event.key === "End") next = paths.length - 1;
                else return;
                event.preventDefault();
                navigate(next, true);
              }}
            >
              <span className="spectrum-nav-number">0{index + 1}</span>
              <Icon size={16} strokeWidth={1.6} />
              <span>{name}</span>
              <span className="spectrum-nav-light" aria-hidden="true" />
            </button>
          ))}
        </div>
        <span className="spectrum-nav-hint">
          <span /> FOLLOW THE LIGHT <ArrowDown size={13} />
        </span>
        <span className="spectrum-navigation-progress" aria-hidden="true" />
      </nav>
      <div className="spectrum-layout">
        <aside className="spectrum-observatory" aria-hidden="true">
          <div className="spectrum-instrument-label">
            <span>PRISM / OPTICAL STUDY</span>
            <span className="spectrum-live">
              <i /> LIVE SPECTRUM
            </span>
          </div>
          <SpectrumBeam
            progressRef={progress}
            activeRef={active}
            directionRef={direction}
          />
          <div className="spectrum-observatory-caption">
            <div className="spectrum-signal-icon">
              <Sparkles size={17} strokeWidth={1.4} />
            </div>
            <div>
              <span>ONE IDEA. INFINITE DIRECTIONS.</span>
              <strong>{current.signal}</strong>
            </div>
            <span className="spectrum-signal-index">
              0{selected + 1}
              <small> / 03</small>
            </span>
          </div>
          <div className="spectrum-observatory-corner" />
        </aside>
        <div className="spectrum-chapters">
          <span className="spectrum-scroll-light" aria-hidden="true" />
          {paths.map((path, index) => {
            const Icon = path.icon;
            return (
              <section
                key={path.id}
                ref={(el) => {
                  chapters.current[index] = el;
                }}
                id={path.id}
                data-spectrum-chapter={index}
                aria-labelledby={`${path.id}-heading`}
                className={`spectrum-chapter${selected === index ? " is-active" : ""}`}
                style={
                  {
                    "--chapter-color": path.color,
                    "--chapter-glow": path.glow,
                  } as React.CSSProperties
                }
              >
                <span className="spectrum-chapter-node" aria-hidden="true">
                  <i />
                </span>
                <span
                  className="spectrum-chapter-connector"
                  aria-hidden="true"
                />
                <div className="spectrum-chapter-topline">
                  <span className="spectrum-chapter-identity">
                    <span>0{index + 1}</span>
                    <Icon size={16} strokeWidth={1.5} /> {path.name}
                  </span>
                  <MoveUpRight size={17} strokeWidth={1} />
                </div>
                <p className="spectrum-chapter-kicker">{path.note}</p>
                <h3 id={`${path.id}-heading`}>
                  <span>{path.title[0]}</span>
                  <span>{path.title[1]}</span>
                </h3>
                <p className="spectrum-chapter-copy">{path.copy}</p>
                <div className="spectrum-chapter-actions">
                  <Link className="spectrum-action-primary" to={path.to}>
                    {path.action}
                    <ArrowUpRight size={16} />
                  </Link>
                  <Link
                    className="spectrum-action-secondary"
                    to={path.secondaryTo}
                  >
                    {path.secondary}
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
                <span className="spectrum-chapter-tag">
                  <span /> {path.tag}
                </span>
              </section>
            );
          })}
        </div>
      </div>
      <div className="spectrum-endnote">
        <span>EXPLORE. INNOVATE. IMPACT.</span>
        <span>
          A little curiosity changes everything.
          <ArrowDown size={13} />
        </span>
      </div>
    </section>
  );
}
