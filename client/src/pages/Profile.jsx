import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Icon from "../components/Icon";
import TiltCard from "../components/TiltCard";
import { DOMAINS } from "../constants";

const HISTORY_PAGE_SIZE = 10;

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user.name);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [targetStreak, setTargetStreak] = useState(user.goals?.targetStreak ?? "");
  const [targetScore, setTargetScore] = useState(user.goals?.targetScore ?? "");
  const [targetWeeklyAttempts, setTargetWeeklyAttempts] = useState(user.goals?.targetWeeklyAttempts ?? "");
  const [savingGoals, setSavingGoals] = useState(false);

  const [attempts, setAttempts] = useState(null);
  const [exporting, setExporting] = useState(false);

  const [historyData, setHistoryData] = useState(null);
  const [historyFilters, setHistoryFilters] = useState({ domain: "", scoreMin: "", scoreMax: "" });
  const [historyPage, setHistoryPage] = useState(1);

  const [achievements, setAchievements] = useState(null);

  useEffect(() => {
    api
      .get("/dashboard/achievements")
      .then((res) => setAchievements(res.data))
      .catch(() => setAchievements([]));
  }, []);

  function loadHistory(page = historyPage, filters = historyFilters) {
    const params = { page, limit: HISTORY_PAGE_SIZE };
    if (filters.domain) params.domain = filters.domain;
    if (filters.scoreMin) params.scoreMin = filters.scoreMin;
    if (filters.scoreMax) params.scoreMax = filters.scoreMax;
    api
      .get("/attempts", { params })
      .then((res) => setHistoryData(res.data))
      .catch((err) => showToast(err.response?.data?.message || "Failed to load attempt history", "error"));
  }

  useEffect(() => {
    loadHistory(1, historyFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadHistory(historyPage, historyFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyPage]);

  useEffect(() => {
    const t = setTimeout(() => {
      setHistoryPage(1);
      loadHistory(1, historyFilters);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyFilters]);

  async function fetchAllAttempts() {
    if (attempts) return attempts;
    const res = await api.get("/attempts", { params: { limit: 200 } });
    return res.data.items;
  }

  function toCsvValue(value) {
    const str = String(value ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const data = await fetchAllAttempts();
      setAttempts(data);
      const completed = data.filter((a) => a.completedAt);
      const headers = ["domain", "mode", "score", "totalQuestions", "startedAt", "completedAt"];
      const rows = completed.map((a) =>
        [a.domain, a.mode || "standard", a.score, a.totalQuestions, a.startedAt, a.completedAt]
          .map(toCsvValue)
          .join(",")
      );
      const csv = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `prepwise-attempts-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to export CSV", "error");
    } finally {
      setExporting(false);
    }
  }

  async function exportPdf() {
    setExporting(true);
    try {
      const data = await fetchAllAttempts();
      // flushSync forces the .print-only table to actually commit to the DOM
      // before we hand off to window.print(), instead of hoping a fixed delay
      // was long enough for React to finish rendering.
      flushSync(() => setAttempts(data));
      window.print();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to prepare print view", "error");
    } finally {
      setExporting(false);
    }
  }

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function handleNameSubmit(e) {
    e.preventDefault();
    setSavingName(true);
    try {
      await api.put("/auth/me", { name });
      await refreshUser();
      showToast("Profile updated", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update profile", "error");
    } finally {
      setSavingName(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New passwords don't match", "error");
      return;
    }
    setSavingPassword(true);
    try {
      await api.put("/auth/password", { currentPassword, newPassword });
      showToast("Password updated", "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update password", "error");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleGoalsSubmit(e) {
    e.preventDefault();
    setSavingGoals(true);
    try {
      await api.put("/auth/goals", { targetStreak, targetScore, targetWeeklyAttempts });
      await refreshUser();
      showToast("Goals updated", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update goals", "error");
    } finally {
      setSavingGoals(false);
    }
  }

  return (
    <div className="page">
      <p className="page-eyebrow">Account</p>
      <div className="page-heading-row">
        <h1>Profile</h1>
      </div>

      <div className="glass-panel profile-header">
        <span className="user-avatar profile-avatar">{initials}</span>
        <div>
          <h2 style={{ margin: 0 }}>{user.name}</h2>
          <p className="page-sub" style={{ margin: "0.2rem 0 0" }}>
            {user.email}
          </p>
          <div className="profile-meta-row">
            <span className="badge">
              <Icon name="shield" size={13} /> {user.role}
            </span>
            {user.createdAt && (
              <span className="badge">
                <Icon name="calendar" size={13} /> Member since {new Date(user.createdAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>

      <h2 className="section-title">Edit Profile</h2>
      <form className="auth-form glass-panel" style={{ maxWidth: 420, padding: "1.5rem" }} onSubmit={handleNameSubmit}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <button type="submit" className="btn btn-primary" disabled={savingName}>
          {savingName ? "Saving..." : "Save Changes"}
        </button>
      </form>

      <h2 className="section-title">Change Password</h2>
      <form
        className="auth-form glass-panel"
        style={{ maxWidth: 420, padding: "1.5rem" }}
        onSubmit={handlePasswordSubmit}
      >
        <label>
          Current Password
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </label>
        <label>
          New Password
          <input
            type="password"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </label>
        <label>
          Confirm New Password
          <input
            type="password"
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={savingPassword}>
          {savingPassword ? "Updating..." : "Update Password"}
        </button>
      </form>

      <h2 className="section-title">Goals</h2>
      <form className="auth-form glass-panel" style={{ maxWidth: 420, padding: "1.5rem" }} onSubmit={handleGoalsSubmit}>
        <label>
          Target Daily Streak
          <input
            type="number"
            min={1}
            value={targetStreak}
            onChange={(e) => setTargetStreak(e.target.value)}
            placeholder="e.g. 7"
          />
        </label>
        <label>
          Target Average Score
          <input
            type="number"
            min={1}
            max={100}
            value={targetScore}
            onChange={(e) => setTargetScore(e.target.value)}
            placeholder="e.g. 80"
          />
        </label>
        <label>
          Target Weekly Attempts
          <input
            type="number"
            min={1}
            value={targetWeeklyAttempts}
            onChange={(e) => setTargetWeeklyAttempts(e.target.value)}
            placeholder="e.g. 5"
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={savingGoals}>
          {savingGoals ? "Saving..." : "Save Goals"}
        </button>
      </form>

      <h2 className="section-title">Achievements</h2>
      {!achievements ? (
        <div className="glass-panel empty-state">
          <p>Loading achievements...</p>
        </div>
      ) : (
        <div className="achievement-grid">
          {achievements.map((a) => (
            <TiltCard key={a.key}>
              <div className={a.earned ? "achievement-card earned" : "achievement-card"}>
                <div className="stat-icon">
                  <Icon name={a.earned ? "award" : "lock"} size={18} />
                </div>
                <p className="achievement-label">{a.label}</p>
                <p className="page-sub" style={{ margin: "0.25rem 0 0" }}>
                  {a.description}
                </p>
                {a.earned && (
                  <p className="page-sub" style={{ margin: "0.4rem 0 0", color: "var(--success)" }}>
                    Earned {new Date(a.earnedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </TiltCard>
          ))}
        </div>
      )}

      <h2 className="section-title">Attempt History</h2>
      <div className="toolbar">
        <select
          className="pill-select"
          value={historyFilters.domain}
          onChange={(e) => setHistoryFilters((f) => ({ ...f, domain: e.target.value }))}
        >
          <option value="">All Domains</option>
          {DOMAINS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <input
          className="pill-select"
          style={{ maxWidth: 120 }}
          type="number"
          placeholder="Min score"
          value={historyFilters.scoreMin}
          onChange={(e) => setHistoryFilters((f) => ({ ...f, scoreMin: e.target.value }))}
        />
        <input
          className="pill-select"
          style={{ maxWidth: 120 }}
          type="number"
          placeholder="Max score"
          value={historyFilters.scoreMax}
          onChange={(e) => setHistoryFilters((f) => ({ ...f, scoreMax: e.target.value }))}
        />
      </div>

      {!historyData ? (
        <div className="glass-panel empty-state">
          <p>Loading...</p>
        </div>
      ) : historyData.items.length === 0 ? (
        <div className="glass-panel empty-state">
          <p>No attempts match these filters.</p>
        </div>
      ) : (
        <>
          <ul className="recent-list">
            {historyData.items.map((a) => (
              <li key={a._id} className="glass-panel recent-item">
                <span>
                  <strong>{a.domain}</strong>
                  <span className="badge" style={{ marginLeft: 8 }}>
                    {a.mode || "standard"}
                  </span>
                  <span style={{ color: "var(--text-muted)", marginLeft: 8, fontSize: "0.82rem" }}>
                    {a.completedAt ? new Date(a.completedAt).toLocaleString() : "In progress"}
                  </span>
                </span>
                <span className={a.score >= 60 ? "correct" : "incorrect"} style={{ fontWeight: 700 }}>
                  {a.score}%
                </span>
              </li>
            ))}
          </ul>
          <div className="pagination-row">
            <button
              className="btn btn-ghost btn-sm"
              disabled={historyPage <= 1}
              onClick={() => setHistoryPage((p) => p - 1)}
            >
              Previous
            </button>
            <span className="page-sub">
              Page {historyData.page} of {historyData.totalPages} ({historyData.total} total)
            </span>
            <button
              className="btn btn-ghost btn-sm"
              disabled={historyPage >= historyData.totalPages}
              onClick={() => setHistoryPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}

      <h2 className="section-title">Export History</h2>
      <div className="glass-panel" style={{ padding: "1.5rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button className="btn btn-ghost" onClick={exportCsv} disabled={exporting}>
          <Icon name="calendar" size={14} /> Download CSV
        </button>
        <button className="btn btn-ghost" onClick={exportPdf} disabled={exporting}>
          <Icon name="briefcase" size={14} /> Print / Save as PDF
        </button>
      </div>

      {attempts && (
        <div className="print-only">
          <h1>{user.name} — Interview Attempt History</h1>
          <p>{user.email}</p>
          <table>
            <thead>
              <tr>
                <th>Domain</th>
                <th>Mode</th>
                <th>Score</th>
                <th>Questions</th>
                <th>Started</th>
                <th>Completed</th>
              </tr>
            </thead>
            <tbody>
              {attempts
                .filter((a) => a.completedAt)
                .map((a) => (
                  <tr key={a._id}>
                    <td>{a.domain}</td>
                    <td>{a.mode || "standard"}</td>
                    <td>{a.score}%</td>
                    <td>{a.totalQuestions}</td>
                    <td>{new Date(a.startedAt).toLocaleString()}</td>
                    <td>{new Date(a.completedAt).toLocaleString()}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
