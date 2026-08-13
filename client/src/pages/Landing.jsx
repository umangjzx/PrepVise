import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import TiltCard from "../components/TiltCard";
import Icon from "../components/Icon";

const FEATURES = [
  {
    icon: "grid",
    title: "Categorized Question Bank",
    desc: "Filter by domain, difficulty, and company tag across DSA, Web Dev, HR, and Aptitude.",
  },
  {
    icon: "clock",
    title: "Timed Mock Interviews",
    desc: "Countdown-driven sessions with configurable difficulty and length, instant MCQ scoring.",
  },
  {
    icon: "trending-up",
    title: "Progress Analytics",
    desc: "A personalized dashboard with score trends, topic breakdowns, and a practice streak heatmap.",
  },
  {
    icon: "star",
    title: "Bookmarks & Revision",
    desc: "Save tricky questions to a dedicated revision list you can revisit anytime.",
  },
  {
    icon: "trophy",
    title: "Leaderboard",
    desc: "See how your average score stacks up against other candidates on the platform.",
  },
  {
    icon: "command",
    title: "Command Palette",
    desc: "Press Ctrl/Cmd+K to jump anywhere or search the question bank instantly.",
  },
  {
    icon: "shield",
    title: "Secure by Design",
    desc: "bcrypt-hashed passwords, JWT sessions, and role-based access for candidates and admins.",
  },
  {
    icon: "wrench",
    title: "Admin Content Studio",
    desc: "Full CRUD over the question bank plus platform-wide usage stats, all in one panel.",
  },
];

const STATS = [
  { value: "4", label: "Question domains" },
  { value: "3", label: "Difficulty tiers" },
  { value: "∞", label: "Mock sessions" },
  { value: "100%", label: "Free to practice" },
];

export default function Landing() {
  const { user, loading } = useAuth();

  if (!loading && user) return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;

  return (
    <div className="page fade-in">
      <section className="landing-hero">
        <span className="landing-badge">
          <Icon name="sparkles" size={13} /> Built for interview-ready candidates
        </span>
        <h1>
          Ace every interview with <span className="gradient-text">PrepWise</span>
        </h1>
        <p>
          One authenticated platform for question practice, timed mock interviews, and progress
          analytics — no more scattered PDFs and disconnected tools.
        </p>
        <div className="landing-cta">
          <Link to="/register" className="btn btn-primary">
            Get started free <Icon name="arrow-right" size={15} />
          </Link>
          <Link to="/login" className="btn btn-ghost">
            I have an account
          </Link>
        </div>
      </section>

      <div className="landing-stats-strip">
        {STATS.map((s) => (
          <div key={s.label} className="landing-stat">
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      <div className="landing-feature-grid">
        {FEATURES.map((f) => (
          <TiltCard key={f.title} className="feature-card-wrap">
            <div className="feature-card">
              <div className="feature-icon">
                <Icon name={f.icon} size={20} />
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          </TiltCard>
        ))}
      </div>

      <footer className="landing-footer">
        <div className="navbar-brand" style={{ fontSize: "1rem" }}>
          <span className="brand-mark" style={{ width: 24, height: 24 }}>
            <Icon name="sparkles" size={13} />
          </span>
          PrepWise
        </div>
        <p>Built for 22MDC55 — Full Stack Development Laboratory.</p>
      </footer>
    </div>
  );
}
