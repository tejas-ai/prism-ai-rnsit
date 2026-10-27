import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Code2,
  Cpu,
  MoveDown,
  CalendarDays,
  MapPin,
  Workflow,
  Layers3,
  Terminal,
  Globe2,
} from "lucide-react";
import { usePlatform } from "./context";
import SpectrumJourney from "./SpectrumJourney";
import CommunityScene from "./CommunityScene";
import { useCinematicMotion } from "./useCinematicMotion";
import { useServerNow } from "./useServerNow";

export function Countdown({ date }: { date?: string }) {
  const now = useServerNow();
  const target = date ? new Date(date).getTime() : NaN;
  if (!Number.isFinite(target))
    return <span className="muted">Next mission coming soon</span>;
  const diff = Math.max(0, target - now);
  if (!diff) return <span className="badge">Mission closed</span>;
  return (
    <div className="countdown" aria-label="Mission time remaining">
      {[
        [Math.floor(diff / 86400000), "DAYS"],
        [Math.floor(diff / 3600000) % 24, "HRS"],
        [Math.floor(diff / 60000) % 60, "MIN"],
        [Math.floor(diff / 1000) % 60, "SEC"],
      ].map(([value, label]) => (
        <div key={label}>
          <strong>{String(value).padStart(2, "0")}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}
function Art({ variant = 0 }: { variant?: number }) {
  return (
    <div className={`event-art art-${variant % 3}`} aria-hidden="true">
      {variant % 3 === 0 ? (
        <>
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-orbit orbit-three" />
          <div className="art-core">
            <Sparkles size={28} strokeWidth={1.2} />
          </div>
          <span className="art-code">GEN / 001</span>
          <span className="art-word">
            CREATE
            <br />
            THE UNSEEN.
          </span>
        </>
      ) : variant % 3 === 1 ? (
        <>
          <div className="art-grid" />
          <div className="art-cube cube-one" />
          <div className="art-cube cube-two" />
          <span className="art-code">BUILD / 002</span>
          <span className="art-word">
            LESS TALK.
            <br />
            MORE BUILD.
          </span>
        </>
      ) : (
        <>
          <div className="art-lines">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} style={{ transform: `rotate(${i * 15}deg)` }} />
            ))}
          </div>
          <span className="art-code">THINK / 003</span>
          <span className="art-word">
            BEYOND
            <br />
            THE PROMPT.
          </span>
        </>
      )}
    </div>
  );
}

function ProjectCard3D({
  project,
  index,
  children,
}: {
  project: any;
  index: number;
  children: React.ReactNode;
}) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const [motionStyle, setMotionStyle] = useState<React.CSSProperties>({});
  const [glareStyle, setGlareStyle] = useState<React.CSSProperties>({ opacity: 0 });
  const rafId = useRef<number | null>(null);
  const resetTimer = useRef<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (typeof window !== "undefined") {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (window.matchMedia("(pointer: coarse)").matches) return;
    }

    if (resetTimer.current) {
      window.clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }

    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width - 0.5;
    const py = y / rect.height - 0.5;

    const rotX = (-py * 14).toFixed(2);
    const rotY = (px * 14).toFixed(2);
    const shadowX = (-px * 20).toFixed(1);
    const shadowY = (22 - py * 16).toFixed(1);
    const glareX = ((px + 0.5) * 100).toFixed(1);
    const glareY = ((py + 0.5) * 100).toFixed(1);

    if (rafId.current) cancelAnimationFrame(rafId.current);
    rafId.current = requestAnimationFrame(() => {
      setMotionStyle({
        transform: `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(30px) translateY(-12px) scale3d(1.028, 1.028, 1.028)`,
        boxShadow: `${shadowX}px ${shadowY}px 48px rgba(0, 0, 0, 0.75), 0 0 35px rgba(168, 85, 247, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.22)`,
        borderColor: "rgba(192, 132, 252, 0.8)",
        zIndex: 10,
        transition: "transform 0.08s ease-out, box-shadow 0.08s ease-out, border-color 0.2s ease",
      });
      setGlareStyle({
        opacity: 1,
        background: `radial-gradient(circle 320px at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.22) 0%, rgba(192, 132, 252, 0.12) 40%, transparent 75%)`,
        transition: "opacity 0.2s ease",
      });
    });
  };

  const handleMouseLeave = () => {
    if (rafId.current) cancelAnimationFrame(rafId.current);
    setMotionStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px) translateY(0px) scale3d(1, 1, 1)",
      boxShadow: "",
      borderColor: "",
      zIndex: 1,
      transition: "transform 0.5s cubic-bezier(0.23, 1, 0.32, 1), box-shadow 0.5s cubic-bezier(0.23, 1, 0.32, 1), border-color 0.35s ease",
    });
    setGlareStyle({
      opacity: 0,
      transition: "opacity 0.35s ease",
    });
    resetTimer.current = window.setTimeout(() => {
      setMotionStyle({});
    }, 520);
  };

  useEffect(() => {
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  return (
    <Link
      ref={cardRef}
      to={`/projects/${project.id}`}
      data-reveal
      className={`project-card project-${index}`}
      style={motionStyle}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="project-card-glare" style={glareStyle} aria-hidden="true" />
      {children}
    </Link>
  );
}

export default function Home() {
  const { content, openAuth, user } = usePlatform();
  const root = useRef<HTMLDivElement>(null);
  const projectCarouselRef = useRef<HTMLDivElement>(null);
  const [activeProject, setActiveProject] = useState(0);
  const moveProject = (direction: number) => {
    const track = projectCarouselRef.current;
    if (!track) return;
    const cards = Array.from(track.querySelectorAll<HTMLElement>(".project-card"));
    if (!cards.length) return;
    const nearest = cards.reduce((closest, card, index) =>
      Math.abs(card.getBoundingClientRect().left - track.getBoundingClientRect().left) < Math.abs(cards[closest].getBoundingClientRect().left - track.getBoundingClientRect().left)
        ? index : closest, 0);
    const next = Math.max(0, Math.min(cards.length - 1, nearest + direction));
    track.scrollTo({ left: track.scrollLeft + cards[next].getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    setActiveProject(next);
  };
  useCinematicMotion(root);
  const events = (content.events || [])
    .filter((event: any) => ["upcoming", "ongoing"].includes(event.status))
    .sort((a: any, b: any) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .slice(0, 3);
  const projects = (content.projects || []).slice(0, 3);
  const mission = (content.missions || [])[0];
  const tools = content.tools || [];
  const announcements = [...(content.announcements || [])]
    .sort(
      (a: any, b: any) =>
        Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
        Date.parse(b.publishAt || b.date || 0) -
          Date.parse(a.publishAt || a.date || 0),
    )
    .slice(0, 3);
  const impact = content.impact || [];
  const hasVerifiedImpact = impact.some((item: any) => item.verified);
  const learning = [
    {
      title: "Start with the foundations",
      sub: "Python · Mathematics · Machine Learning",
      icon: Code2,
      to: "/learn",
    },
    {
      title: "Build with generative AI",
      sub: "LLMs · Prompt Engineering · RAG",
      icon: Sparkles,
      to: "/roadmaps",
    },
    {
      title: "Make agents that do things",
      sub: "Agentic workflows · Tools · Automation",
      icon: Workflow,
      to: "/learn?category=AI%20Agents",
    },
  ];
  return (
    <div ref={root} className="experience">
      <section className="hero" aria-labelledby="hero-title">
        <picture className="hero-landscape">
          <source
            media="(max-width: 700px)"
            srcSet="/art/prism-world-mobile.webp"
          />
          <img
            src="/art/prism-world.webp"
            alt=""
            width="1672"
            height="941"
            fetchPriority="high"
          />
        </picture>
        <div className="hero-shade" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">
              <span className="status-dot" /> PRISM AI / RNSIT, BENGALURU
            </p>
            <h1 id="hero-title">
              Stay curious.
              <br />
              Build <span className="hero-outline">what’s</span>
              <br />
              <span className="sunset-text">next.</span>
              <span className="hero-star" aria-hidden="true">
                ✳
              </span>
            </h1>
            <p className="hero-description">
              Big ideas need good company. Find yours.
              <br />
              The student community for learning, making,
              <br className="desktop-break" /> and exploring the possibilities
              of AI.
            </p>
            <div className="hero-actions">
              {user ? (
                <Link className="button button-primary" to="/community">
                  Find your people <ArrowUpRight size={19} />
                </Link>
              ) : (
                <button className="button button-primary" onClick={openAuth}>
                  Find your people <ArrowUpRight size={19} />
                </button>
              )}
              <Link className="button button-glass" to="/events">
                Explore what’s on <ArrowRight size={18} />
              </Link>
            </div>
          </div>
          <div className="hero-caption" aria-hidden="true">
            <span>ONE IDEA.</span>
            <strong>Infinite directions.</strong>
            <i>THE PRISM EFFECT / 001</i>
          </div>
          <div className="hero-bottom">
            <a href="#discover" className="scroll-link">
              <span className="scroll-circle">
                <MoveDown size={16} />
              </span>{" "}
              A LITTLE SCROLL. A NEW PERSPECTIVE.
            </a>
            <div className="hero-affiliation">
              <img
                src="/brand/rnsit.webp"
                alt="RNS Institute of Technology crest"
                width="34"
                height="36"
              />
              <img
                className="anniversary-logo"
                src="/brand/rnsit-25.webp"
                alt="RNSIT 25 years"
                width="36"
                height="40"
              />
              <span>
                RNS INSTITUTE
                <br />
                OF TECHNOLOGY
              </span>
            </div>
          </div>
        </div>
      </section>

      <div
        className="discipline-strip"
        aria-label="Our areas of interest"
        tabIndex={0}
      >
        <div className="discipline-track">
          {[
            "GENERATIVE AI",
            "AGENTIC AI",
            "MACHINE LEARNING",
            "COMPUTER VISION",
            "NATURAL LANGUAGE",
            "AI AUTOMATION",
            "MULTIMODAL AI",
            "PROMPT ENGINEERING",
          ].map((item, i) => (
            <span key={item}>
              <span className={`spectrum-dot dot-${i % 3}`} />
              {item}
            </span>
          ))}
        </div>
      </div>

      <SpectrumJourney />

      <section className="section container" id="events-preview">
        <div className="section-heading" data-reveal>
          <div>
            <p className="eyebrow">
              <span>02 /</span> IN THE ORBIT
            </p>
            <h2>
              Your next <span className="serif-word">“what if?”</span>
              <br />
              starts here.
            </h2>
          </div>
          <div className="section-heading-right">
            <p>
              Big ideas. Real connections.
              <br />
              Experiences that move you forward.
            </p>
            <Link className="text-link" to="/events">
              Explore all events <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
        {content.demo && (
          <p className="demo-note">
            <span /> Preview calendar · Illustrative events for exploring the
            platform
          </p>
        )}
        <p className="collection-hint">
          Swipe to find your next experience <ArrowRight size={14} />
        </p>
        <div
          className="event-grid"
          tabIndex={0}
          role="region"
          aria-label="Featured events"
        >
          {events.map((event: any, index: number) => (
            <Link
              to={`/events/${event.id}`}
              className="event-card"
              data-reveal
              key={event.id}
            >
              <Art variant={index} />
              <div className="event-card-body">
                <div className="card-topline">
                  <span className={`category category-${index}`}>
                    {event.category || event.type || "Experience"}
                  </span>
                  <ArrowUpRight className="card-arrow" size={20} />
                </div>
                <h3>{event.title}</h3>
                <p>{event.description}</p>
                <div className="event-meta">
                  <span>
                    <CalendarDays size={13} />
                    {event.startsAt || event.date || event.startDate
                      ? new Date(
                          event.startsAt || event.date || event.startDate,
                        ).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          timeZone: "Asia/Kolkata",
                        })
                      : "Coming soon"}
                  </span>
                  <span>
                    <MapPin size={13} />
                    {event.venue || "RNSIT Campus"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
        {!events.length && (
          <div className="empty-inline">
            <CalendarDays size={24} />
            <p>The next chapter is taking shape. Check back for events.</p>
            <Link to="/announcements" className="text-link">
              Club announcements <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>

      <section className="mission-section container">
        <div className="mission-panel" data-reveal>
          <div className="mission-art" aria-hidden="true">
            <div className="mission-portal portal-a" />
            <div className="mission-portal portal-b" />
            <div className="mission-portal portal-c" />
            <div className="portal-center">
              <Terminal size={51} strokeWidth={1} />
            </div>
            <span className="mission-art-label">
              HUMAN CURIOSITY × ARTIFICIAL INTELLIGENCE
            </span>
          </div>
          <div className="mission-copy">
            <p className="eyebrow">
              <span className="status-dot" /> 03 / YOUR MIND. YOUR SUPERPOWER.
            </p>
            <h2 className="mission-title">
              Enter the
              <br />
              <span>PromptVerse.</span>
              <Sparkles className="mission-spark" size={30} />
            </h2>
            <p>
              One mission. Endless possibilities. Put your prompts to the test,
              earn your place, and turn imagination into impact.
            </p>
            <div className="mission-current">
              <span>THE CURRENT CHALLENGE</span>
              <strong>
                {mission?.title || "Your next challenge is on the horizon"}
              </strong>
            </div>
            <div className="mission-bottom">
              <Link className="button button-light" to="/promptverse">
                Accept the challenge <ArrowUpRight size={17} />
              </Link>
              <Countdown date={mission?.deadline} />
            </div>
          </div>
        </div>
      </section>

      <section className="section container projects-preview">
        <div className="section-heading" data-reveal>
          <div>
            <p className="eyebrow">
              <span>04 /</span> MADE OF CURIOSITY
            </p>
            <h2>
              Less <span className="serif-word">someday.</span>
              <br />
              More <span className="gradient-text">built today.</span>
            </h2>
          </div>
          <div className="section-heading-right">
            <p>
              From a spark on a whiteboard
              <br />
              to something the world can use.
            </p>
            <Link className="text-link" to="/projects">
              Inside the project lab <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
        <p className="collection-hint">
          A few ideas worth exploring <ArrowRight size={14} />
        </p>
        <div
          className="project-grid"
          ref={projectCarouselRef}
          onScroll={(event) => {
            const track = event.currentTarget;
            const cards = Array.from(track.querySelectorAll<HTMLElement>(".project-card"));
            if (!cards.length) return;
            const nearest = cards.reduce((closest, card, index) =>
              Math.abs(card.getBoundingClientRect().left - track.getBoundingClientRect().left) < Math.abs(cards[closest].getBoundingClientRect().left - track.getBoundingClientRect().left)
                ? index : closest, 0);
            setActiveProject(nearest);
          }}
          tabIndex={0}
          role="region"
          aria-label="Featured projects carousel"
        >
          {projects.map((project: any, i: number) => (
            <ProjectCard3D
              project={project}
              index={i}
              key={project.id}
            >
              <div className="project-visual" aria-hidden="true">
                {i === 0 ? (
                  <div className="neural-visual">
                    <div className="neural-ring" />
                    <div className="neural-ring" />
                    <div className="neural-ring" />
                    <div className="neural-core">
                      <Cpu size={38} strokeWidth={1} />
                    </div>
                    <span>CONNECTING THE DOTS.</span>
                  </div>
                ) : i === 1 ? (
                  <div className="code-visual">
                    <div>
                      <i />
                      <i />
                      <i />
                      <span>vision.py</span>
                    </div>
                    <p>
                      <em>import</em> possibility
                    </p>
                    <p>
                      <b>model</b> = create_future()
                    </p>
                    <p className="code-indent">
                      vision.<em>transform</em>(world)
                    </p>
                    <div className="code-output">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    <small>NEW PERSPECTIVES, UNLOCKED.</small>
                  </div>
                ) : (
                  <div className="agent-visual">
                    <div>
                      <Globe2 size={20} />
                      <span />
                    </div>
                    <div>
                      <Workflow size={28} />
                      <span />
                    </div>
                    <div>
                      <Layers3 size={20} />
                    </div>
                    <p>IDEA → INTELLIGENCE → IMPACT</p>
                  </div>
                )}
              </div>
              <div className="project-info">
                <span className="eyebrow">
                  {project.category || "STUDENT INNOVATION"}
                </span>
                <div>
                  <h3>{project.title}</h3>
                  <ArrowUpRight size={22} />
                </div>
                <p>{project.description}</p>
                <div className="tag-row">
                  {(project.technologies || project.tags || ["AI", "Community"])
                    .slice(0, 3)
                    .map((tag: string) => (
                      <span key={tag}>{tag}</span>
                    ))}
                </div>
              </div>
            </ProjectCard3D>
          ))}
        </div>
        {projects.length > 1 && (
          <div className="project-carousel-controls" aria-label="Featured project carousel controls">
            <span className="project-carousel-count" aria-live="polite">{activeProject + 1} / {projects.length}</span>
            <div className="project-carousel-dots" role="group" aria-label="Choose a project">
              {projects.map((project: any, index: number) => (
                <button key={project.id} type="button" aria-label={`Show project ${index + 1}: ${project.title}`}
                  aria-current={activeProject === index ? "true" : undefined}
                  onClick={() => {
                    const card = projectCarouselRef.current?.querySelectorAll<HTMLElement>(".project-card")[index];
                    if (card) projectCarouselRef.current?.scrollTo({left: projectCarouselRef.current.scrollLeft + card.getBoundingClientRect().left - projectCarouselRef.current.getBoundingClientRect().left, behavior: "smooth"});
                    setActiveProject(index);
                  }} />
              ))}
            </div>
            <div className="project-carousel-arrows">
              <button type="button" onClick={() => moveProject(-1)} disabled={activeProject === 0} aria-label="Previous project"><ChevronLeft size={19}/></button>
              <button type="button" onClick={() => moveProject(1)} disabled={activeProject >= projects.length - 1} aria-label="Next project"><ChevronRight size={19}/></button>
            </div>
          </div>
        )}
        {content.demo && projects.length > 0 && (
          <p className="quiet-note">
            Concept project showcases. Club submissions will appear here after
            review.
          </p>
        )}
      </section>

      <section className="learning-section">
        <div className="container learning-grid">
          <div>
            <p className="eyebrow">
              <span>05 /</span> ALWAYS IN BETA. ALWAYS LEARNING.
            </p>
            <h2>
              Go from
              <br />
              <span className="serif-word">“I wonder”</span>
              <br />
              to <span className="gradient-text">“I made this.”</span>
            </h2>
            <p className="learning-description">
              Find your starting point. Follow your curiosity.
              <br />
              We’ll bring the resources, roadmaps, and community.
            </p>
            <div className="learning-paths">
              {learning.map(({ title, sub, icon: Icon, to }, i) => (
                <Link to={to} key={title}>
                  <span className={`path-icon path-${i}`}>
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{sub}</p>
                  </div>
                  <ChevronRight size={18} />
                </Link>
              ))}
            </div>
            <Link className="text-link" to="/learn">
              Open the knowledge hub <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="tool-card">
            <div className="tool-header">
              <span className="eyebrow">THE WEEKLY DISCOVERY</span>
              <span className="badge">TOOL SPOTLIGHT</span>
            </div>
            <div className="tool-orb" aria-hidden="true">
              <span />
              <Sparkles size={42} strokeWidth={1} />
            </div>
            <h3>
              A new tool.
              <br />A new <span>superpower.</span>
            </h3>
            <p>
              Meet {tools[0]?.title || "your next favorite AI tool"}. Explore
              the possibilities, try a real workflow, and add something powerful
              to your toolkit.
            </p>
            <div className="tool-card-bottom">
              <Link className="button button-secondary" to="/tools">
                Discover this week’s tool <ArrowUpRight size={17} />
              </Link>
              <span>01 / WEEKLY SERIES</span>
            </div>
          </div>
        </div>
      </section>

      {announcements.length > 0 && (
        <section className="section container">
          <div className="section-heading" data-reveal>
            <div>
              <p className="eyebrow">FROM THE CLUB</p>
              <h2>
                Good things.
                <br />
                <span className="serif-word">Worth knowing.</span>
              </h2>
            </div>
            <Link to="/announcements" className="text-link">
              All announcements <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="home-announcement-grid">
            {announcements.map((item: any) => (
              <Link
                to="/announcements"
                key={item.id}
                className="home-announcement"
              >
                <span className="badge">
                  {item.demo ? "Illustrative announcement" : item.category}
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <small>
                  {item.pinned ? "Pinned update · " : ""}Read announcement ↗
                </small>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section className="section container impact-section">
        <div className="section-heading" data-reveal>
          <div>
            <p className="eyebrow">OUR SHARED AMBITION</p>
            <h2>
              Small sparks.
              <br />
              <span className="serif-word">Collective impact.</span>
            </h2>
          </div>
          <div className="section-heading-right">
            <p>
              Our ambitions for the community we’re building.
              <br />
              Every idea moves us one step closer.
            </p>
            <span className="badge">
              {hasVerifiedImpact
                ? "VERIFIED MEASURES & LABELED GOALS"
                : "COMMUNITY GOALS"}
            </span>
          </div>
        </div>
        <div className="impact-grid">
          {impact.map((item: any) => (
            <div key={item.id}>
              <strong>
                {item.value}
                <span>{item.suffix || ""}</span>
              </strong>
              <p>{item.title}</p>
              <small>
                {item.verified ? "Verified measure" : "Community goal"}
              </small>
              {item.verified && item.sourceUrl && (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-link"
                >
                  Verification source ↗
                </a>
              )}
            </div>
          ))}
        </div>
        {!impact.length && (
          <p className="muted">
            Verified measures and clearly labeled community goals will appear
            here when published by the club.
          </p>
        )}
        <Link className="text-link impact-link" to="/about">
          The vision behind PRISM AI <ArrowUpRight size={17} />
        </Link>
      </section>

      <CommunityScene />
    </div>
  );
}
