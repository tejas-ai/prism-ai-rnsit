import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  Code2,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { usePlatform } from "./context";

export default function CommunityScene() {
  const { user, openAuth } = usePlatform();
  return (
    <section
      className="clubhouse container"
      aria-labelledby="clubhouse-heading"
    >
      <div className="clubhouse-copy" data-reveal>
        <p className="eyebrow">06 / BETTER IN GOOD COMPANY</p>
        <h2 id="clubhouse-heading">
          A little different.
          <br />
          <span>A lot like you.</span>
        </h2>
        <p>
          For the “what if” people. The first-time coders. The late-night
          tinkerers. There’s a place for your kind of curious here.
        </p>
        <div className="clubhouse-actions">
          {user ? (
            <Link className="button button-primary" to="/community">
              Find your people <ArrowUpRight size={18} />
            </Link>
          ) : (
            <button className="button button-primary" onClick={openAuth}>
              Find your people <ArrowUpRight size={18} />
            </button>
          )}
          <Link className="text-link" to="/community">
            Take a look around <ArrowRight size={17} />
          </Link>
        </div>
        <span className="clubhouse-note">
          <Users size={16} /> Different skills. Shared curiosity.
        </span>
      </div>
      <div
        className="clubhouse-scene"
        aria-label="Find your place in the community"
      >
        <div className="clubhouse-orbit" aria-hidden="true" />
        <span className="clubhouse-star" aria-hidden="true">
          ✳
        </span>
        <span className="clubhouse-sticker" aria-hidden="true">
          YOUR IDEAS
          <br />
          BELONG HERE ↗
        </span>
        <Link to="/community" className="clubhouse-tile tile-question">
          <span className="tile-symbol">
            <MessageCircle size={24} />
          </span>
          <span className="eyebrow">START A CONVERSATION</span>
          <strong>
            No question
            <br />
            too small.
          </strong>
          <span className="tile-action">
            Ask the community <ArrowUpRight size={18} />
          </span>
        </Link>
        <Link to="/projects" className="clubhouse-tile tile-build">
          <span className="tile-symbol">
            <Code2 size={24} />
          </span>
          <span className="eyebrow">MAKE SOMETHING TOGETHER</span>
          <strong>
            Your next
            <br />
            “we built that.”
          </strong>
          <span className="tile-action">
            Explore the lab <ArrowUpRight size={18} />
          </span>
        </Link>
        <Link to="/promptverse" className="clubhouse-tile tile-challenge">
          <Sparkles size={26} />
          <span>
            Big idea energy.<small>Try a creative challenge</small>
          </span>
          <ArrowUpRight size={20} />
        </Link>
      </div>
    </section>
  );
}
