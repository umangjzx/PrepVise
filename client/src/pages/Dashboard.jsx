import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import TiltCard from "../components/TiltCard";
import Icon from "../components/Icon";
import { SkeletonPage } from "../components/Skeleton";

const WEEKS = 18;

function buildHeatmap(attempts) {
  const counts = new Map();
  for (const a of attempts) {
    const day = new Date(a.completedAt || a.createdAt).toISOString().slice(0, 10);
    counts.set(day, (counts.get(day) || 0) + 1);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const totalDays = WEEKS * 7;
  const start = new Date(today);
  start.setDate(start.getDate() - (totalDays - 1) - today.getDay());

  const cells = [];
  for (let i = 0; i < totalDays + 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (d > today) break;
    const key = d.toISOString().slice(0, 10);
    const count = counts.get(key) || 0;
    const level = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
    cells.push({ date: key, level });
  }
  return cells;
}

function ChartTooltip({ active, payload, label, suffix = "% avg" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>: {payload[0].value}
      {suffix}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [heatmapCells, setHeatmapCells] = useState([]);
  const [trend, setTrend] = useState([]);
  const [daily, setDaily] = useState(null);
  const [dailyRevealed, setDailyRevealed] = useState(false);
  const [mastery, setMastery] = useState([]);
  const [percentile, setPercentile] = useState([]);
  const [weeklyAttempts, setWeeklyAttempts] = useState(0);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard"),
      api.get("/attempts", { params: { limit: 200 } }),
      api.get("/questions/daily/today"),
      api.get("/dashboard/mastery"),
      api.get("/dashboard/percentile"),
    ])
      .then(([dashRes, attemptsRes, dailyRes, masteryRes, percentileRes]) => {
        setData(dashRes.data);
        const completed = attemptsRes.data.items.filter((a) => a.completedAt);
        setHeatmapCells(buildHeatmap(completed));
        setTrend(
          completed
            .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
            .slice(-10)
            .map((a, i) => ({ label: `#${i + 1}`, score: a.score }))
        );
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        setWeeklyAttempts(completed.filter((a) => new Date(a.completedAt) >= weekAgo).length);
        setDaily(dailyRes.data);
        setMastery(masteryRes.data);
        setPercentile(percentileRes.data);
      })
      .catch((err) => showToast(err.response?.data?.message || "Failed to load dashboard", "error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const weakestDomain = mastery.length > 0 ? [...mastery].sort((a, b) => a.masteryPct - b.masteryPct)[0].domain : null;

  const goals = user.goals || {};
  const hasGoals = goals.targetStreak || goals.targetScore || goals.targetWeeklyAttempts;

  async function toggleDailyBookmark() {
    try {
      await api.post(`/questions/${daily._id}/bookmark`);
      setDaily((d) => ({ ...d, isBookmarked: !d.isBookmarked }));
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update bookmark", "error");
    }
  }

  if (!data) return <SkeletonPage />;

  return (
    <div className="page">
      <p className="page-eyebrow">Overview</p>
      <div className="page-heading-row">
        <h1>Welcome back, {user.name.split(" ")[0]}</h1>
      </div>

      <div className="stat-row">
        <TiltCard>
          <div className="stat-card">
            <div className="stat-icon">
              <Icon name="target" size={18} />
            </div>
            <span className="stat-value">{data.totalAttempts}</span>
            <span className="stat-label">Total Attempts</span>
          </div>
        </TiltCard>
        <TiltCard>
          <div className="stat-card">
            <div className="stat-icon">
              <Icon name="trending-up" size={18} />
            </div>
            <span className="stat-value">{data.averageScore}%</span>
            <span className="stat-label">Average Score</span>
          </div>
        </TiltCard>
        <TiltCard>
          <div className="stat-card">
            <div className="stat-icon">
              <Icon name="grid" size={18} />
            </div>
            <span className="stat-value">{data.topicBreakdown.length}</span>
            <span className="stat-label">Domains Practiced</span>
          </div>
        </TiltCard>
        <TiltCard>
          <div className="stat-card">
            <div className="stat-icon">
              <Icon name="flame" size={18} />
            </div>
            <span className="stat-value">{user.dailyStreak || 0}</span>
            <span className="stat-label">Day Streak</span>
          </div>
        </TiltCard>
      </div>

      {!hasGoals && (
        <p className="page-sub" style={{ margin: "0 0 0.5rem" }}>
          <Link to="/profile" style={{ textDecoration: "underline" }}>
            Set a goal
          </Link>{" "}
          to track your progress toward a target streak, score, or weekly pace.
        </p>
      )}

      {hasGoals && (
        <>
          <h2 className="section-title">Your Goals</h2>
          <div className="glass-panel" style={{ padding: "0.5rem 1.5rem" }}>
            {goals.targetStreak > 0 && (
              <div className="mastery-row">
                <span className="mastery-label">Streak</span>
                <div className="mastery-track">
                  <div
                    className="mastery-fill"
                    style={{ width: `${Math.min(100, ((user.dailyStreak || 0) / goals.targetStreak) * 100)}%` }}
                  />
                </div>
                <span className="mastery-value">
                  {user.dailyStreak || 0}/{goals.targetStreak}
                </span>
              </div>
            )}
            {goals.targetScore > 0 && (
              <div className="mastery-row">
                <span className="mastery-label">Avg Score</span>
                <div className="mastery-track">
                  <div
                    className="mastery-fill"
                    style={{ width: `${Math.min(100, (data.averageScore / goals.targetScore) * 100)}%` }}
                  />
                </div>
                <span className="mastery-value">
                  {data.averageScore}/{goals.targetScore}
                </span>
              </div>
            )}
            {goals.targetWeeklyAttempts > 0 && (
              <div className="mastery-row">
                <span className="mastery-label">This Week</span>
                <div className="mastery-track">
                  <div
                    className="mastery-fill"
                    style={{ width: `${Math.min(100, (weeklyAttempts / goals.targetWeeklyAttempts) * 100)}%` }}
                  />
                </div>
                <span className="mastery-value">
                  {weeklyAttempts}/{goals.targetWeeklyAttempts}
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {daily && (
        <>
          <h2 className="section-title">Daily Challenge</h2>
          <div className="glass-panel daily-challenge">
            <div className="daily-challenge-head">
              <span className="badge">
                <Icon name="sparkles" size={13} /> {daily.domain}
              </span>
              <span className={`badge badge-${daily.difficulty}`}>{daily.difficulty}</span>
            </div>
            <p className="daily-challenge-title">{daily.title}</p>
            {dailyRevealed ? (
              <div className="question-detail" style={{ borderTop: "none", paddingTop: 0 }}>
                {daily.type === "mcq" ? (
                  <ol type="A">
                    {daily.options.map((opt, i) => (
                      <li key={i} style={{ fontWeight: i === daily.correctOptionIndex ? 700 : 400 }}>
                        {opt}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>
                    <em>Model answer:</em> {daily.modelAnswer}
                  </p>
                )}
              </div>
            ) : (
              <button className="btn btn-ghost btn-sm" onClick={() => setDailyRevealed(true)}>
                Reveal Answer
              </button>
            )}
            <button
              className={daily.isBookmarked ? "bookmark-btn active" : "bookmark-btn"}
              style={{ marginTop: "0.9rem" }}
              onClick={toggleDailyBookmark}
            >
              {daily.isBookmarked ? "★ Bookmarked" : "☆ Bookmark"}
            </button>
          </div>
        </>
      )}

      <h2 className="section-title">Score Trend</h2>
      {trend.length < 2 ? (
        <div className="glass-panel empty-state">
          <p>Complete a couple more sessions to see your trend line.</p>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: "1.5rem 1.25rem 0.5rem" }}>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="label" stroke="var(--chart-axis)" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="var(--chart-axis)" fontSize={12} />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="score"
                stroke="var(--chart-line)"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "var(--chart-line)" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <h2 className="section-title">Topic-wise Performance</h2>
      {data.topicBreakdown.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">
            <Icon name="grid" size={26} />
          </div>
          <p>No attempts yet. Start a mock interview to see your stats.</p>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: "1.5rem 1.25rem 0.5rem" }}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.topicBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="domain" stroke="var(--chart-axis)" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="var(--chart-axis)" fontSize={12} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <Bar dataKey="averageScore" fill="url(#barGradient)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="page-heading-row" style={{ marginTop: "1.5rem" }}>
        <h2 className="section-title" style={{ margin: 0 }}>
          Topic Mastery
        </h2>
        {weakestDomain && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(`/interview?domain=${encodeURIComponent(weakestDomain)}`)}
          >
            <Icon name="target" size={14} /> Practice My Weakest Topic ({weakestDomain})
          </button>
        )}
      </div>
      {mastery.length === 0 ? (
        <div className="glass-panel empty-state">
          <p>Complete a mock interview to start building mastery scores.</p>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: "0.5rem 1.5rem" }}>
          {mastery.map((m) => (
            <div key={m.domain} className="mastery-row">
              <span className="mastery-label">{m.domain}</span>
              <div className="mastery-track">
                <div className="mastery-fill" style={{ width: `${m.masteryPct}%` }} />
              </div>
              <span className="mastery-value">{m.masteryPct}%</span>
            </div>
          ))}
        </div>
      )}

      {percentile.length > 0 && (
        <>
          <h2 className="section-title">Percentile Rank</h2>
          <ul className="recent-list">
            {percentile.map((p) => (
              <li key={p.domain} className="glass-panel recent-item">
                <span>
                  <strong>{p.domain}</strong>
                </span>
                <span style={{ color: "var(--text-secondary)" }}>
                  Top {100 - p.percentile}% · Rank {p.rank} of {p.totalCandidates}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="section-title">Practice Streak</h2>
      <div className="glass-panel">
        <div className="heatmap">
          {heatmapCells.map((c) => (
            <div key={c.date} className="heatmap-cell" data-level={c.level} title={c.date} />
          ))}
        </div>
        <div className="heatmap-legend">
          <span>Less</span>
          <div className="heatmap-cell" data-level="0" />
          <div className="heatmap-cell" data-level="1" />
          <div className="heatmap-cell" data-level="2" />
          <div className="heatmap-cell" data-level="3" />
          <div className="heatmap-cell" data-level="4" />
          <span>More</span>
        </div>
      </div>

      <h2 className="section-title">Recent Attempts</h2>
      {data.recentAttempts.length === 0 ? (
        <div className="glass-panel empty-state">
          <p>No recent attempts.</p>
        </div>
      ) : (
        <ul className="recent-list">
          {data.recentAttempts.map((a) => (
            <li key={a.id} className="glass-panel recent-item">
              <span>
                <strong>{a.domain}</strong>
                <span style={{ color: "var(--text-muted)", marginLeft: 8, fontSize: "0.82rem" }}>
                  {new Date(a.completedAt).toLocaleString()}
                </span>
              </span>
              <span className={a.score >= 60 ? "correct" : "incorrect"} style={{ fontWeight: 700 }}>
                {a.score}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
