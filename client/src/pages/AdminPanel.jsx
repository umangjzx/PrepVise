import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import TiltCard from "../components/TiltCard";
import ConfirmDialog from "../components/ConfirmDialog";
import { SkeletonPage } from "../components/Skeleton";
import Icon from "../components/Icon";
import TagInput from "../components/TagInput";
import ContentReview from "../components/ContentReview";
import { DOMAINS, DIFFICULTIES } from "../constants";

const PAGE_SIZE = 20;

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>: {payload[0].value}
    </div>
  );
}

const SAMPLE_CSV = `domain,type,difficulty,companyTags,title,options,correctOptionIndex,modelAnswer,explanation
DSA,mcq,easy,"Google;Amazon","What is the time complexity of binary search?","O(n);O(log n);O(n^2);O(1)",1,,"Halves the search space each step."
HR,subjective,easy,"General","Tell me about yourself.",,,"Structure: role, experience, strengths, fit.",`;

const SAMPLE_JSON = `{
  "questions": [
    {
      "domain": "DSA",
      "type": "mcq",
      "difficulty": "easy",
      "companyTags": ["Google", "Amazon"],
      "title": "What is the time complexity of binary search?",
      "options": ["O(n)", "O(log n)", "O(n^2)", "O(1)"],
      "correctOptionIndex": 1,
      "explanation": "Halves the search space each step."
    }
  ]
}`;

const emptyForm = {
  domain: "DSA",
  type: "mcq",
  difficulty: "easy",
  companyTags: [],
  title: "",
  explanation: "",
  options: ["", "", "", ""],
  correctOptionIndex: 0,
  modelAnswer: "",
};

export default function AdminPanel() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [questionData, setQuestionData] = useState(null);
  const [listSearch, setListSearch] = useState("");
  const [listDomain, setListDomain] = useState("");
  const [listDifficulty, setListDifficulty] = useState("");
  const [listPage, setListPage] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  const [importFormat, setImportFormat] = useState("json");
  const [importContent, setImportContent] = useState("");
  const [importResult, setImportResult] = useState(null);
  const [importing, setImporting] = useState(false);

  const [usersData, setUsersData] = useState(null);
  const [usersSearch, setUsersSearch] = useState("");
  const [usersRole, setUsersRole] = useState("");
  const [usersStatus, setUsersStatus] = useState("");
  const [usersPage, setUsersPage] = useState(1);
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [userAttempts, setUserAttempts] = useState(null);

  const [analytics, setAnalytics] = useState(null);

  const [flagsData, setFlagsData] = useState(null);
  const [flagsStatus, setFlagsStatus] = useState("open");
  const [flagsPage, setFlagsPage] = useState(1);

  const [quality, setQuality] = useState(null);

  const [settingsForm, setSettingsForm] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  function loadStats() {
    api.get("/dashboard/admin").then((res) => setStats(res.data));
  }

  function loadUsers(page = usersPage, search = usersSearch, role = usersRole, status = usersStatus) {
    const params = { page, limit: PAGE_SIZE };
    if (search.trim()) params.search = search.trim();
    if (role) params.role = role;
    if (status) params.status = status;
    api.get("/admin/users", { params }).then((res) => setUsersData(res.data));
  }

  function loadAnalytics() {
    api.get("/admin/analytics").then((res) => setAnalytics(res.data));
  }

  function loadFlags(page = flagsPage, status = flagsStatus) {
    api.get("/admin/flags", { params: { status, page, limit: PAGE_SIZE } }).then((res) => setFlagsData(res.data));
  }

  function loadQuality() {
    api.get("/admin/question-quality").then((res) => setQuality(res.data));
  }

  function loadSettings() {
    api.get("/admin/settings").then((res) => setSettingsForm(res.data));
  }

  function loadQuestions(page = listPage, search = listSearch, domain = listDomain, difficulty = listDifficulty) {
    const params = { page, limit: PAGE_SIZE };
    if (search.trim()) params.search = search.trim();
    if (domain) params.domain = domain;
    if (difficulty) params.difficulty = difficulty;
    api.get("/questions", { params }).then((res) => setQuestionData(res.data));
  }

  useEffect(() => {
    loadStats();
    loadQuestions(1, "");
    loadUsers(1, "");
    loadAnalytics();
    loadFlags(1, "open");
    loadQuality();
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab !== "list") return;
    loadQuestions(listPage, listSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, listPage]);

  useEffect(() => {
    if (tab !== "list") return;
    const t = setTimeout(() => {
      setListPage(1);
      loadQuestions(1, listSearch, listDomain, listDifficulty);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listSearch, listDomain, listDifficulty]);

  useEffect(() => {
    if (tab !== "users") return;
    loadUsers(usersPage, usersSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, usersPage]);

  useEffect(() => {
    if (tab !== "users") return;
    const t = setTimeout(() => {
      setUsersPage(1);
      loadUsers(1, usersSearch, usersRole, usersStatus);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usersSearch, usersRole, usersStatus]);

  useEffect(() => {
    if (tab !== "flags") return;
    loadFlags(flagsPage, flagsStatus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, flagsPage, flagsStatus]);

  function updateForm(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function updateOption(idx, value) {
    setForm((f) => {
      const options = [...f.options];
      options[idx] = value;
      return { ...f, options };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        options: form.type === "mcq" ? form.options.filter((o) => o.trim()) : undefined,
        correctOptionIndex: form.type === "mcq" ? Number(form.correctOptionIndex) : undefined,
      };
      if (editingId) {
        await api.put(`/questions/${editingId}`, payload);
        showToast("Question updated", "success");
      } else {
        await api.post("/questions", payload);
        showToast("Question added", "success");
      }
      setForm(emptyForm);
      setEditingId(null);
      loadQuestions();
      loadStats();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save question", "error");
    }
  }

  function startEdit(q) {
    setEditingId(q._id);
    setTab("manage");
    setForm({
      domain: q.domain,
      type: q.type,
      difficulty: q.difficulty,
      companyTags: q.companyTags || [],
      title: q.title,
      explanation: q.explanation || "",
      options: q.options?.length ? [...q.options, "", "", "", ""].slice(0, 4) : ["", "", "", ""],
      correctOptionIndex: q.correctOptionIndex ?? 0,
      modelAnswer: q.modelAnswer || "",
    });
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.endsWith(".csv")) setImportFormat("csv");
    else if (file.name.endsWith(".json")) setImportFormat("json");
    const reader = new FileReader();
    reader.onload = () => setImportContent(String(reader.result || ""));
    reader.readAsText(file);
  }

  async function handleImport() {
    if (!importContent.trim()) {
      showToast("Paste or upload content to import first", "error");
      return;
    }
    setImporting(true);
    setImportResult(null);
    try {
      const res = await api.post("/questions/import", { format: importFormat, content: importContent });
      setImportResult(res.data);
      showToast(`Imported ${res.data.inserted} question(s)`, res.data.failed.length ? "info" : "success");
      loadStats();
      loadQuestions();
    } catch (err) {
      showToast(err.response?.data?.message || "Import failed", "error");
    } finally {
      setImporting(false);
    }
  }

  async function confirmDelete() {
    const id = pendingDelete;
    setPendingDelete(null);
    try {
      await api.delete(`/questions/${id}`);
      showToast("Question deleted", "success");
      loadQuestions();
      loadStats();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete question", "error");
    }
  }

  async function editQuestionById(id) {
    try {
      const res = await api.get(`/questions/${id}`);
      startEdit(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load question", "error");
    }
  }

  async function changeUserRole(id, role) {
    try {
      await api.patch(`/admin/users/${id}/role`, { role });
      showToast("Role updated", "success");
      loadUsers();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update role", "error");
    }
  }

  async function changeUserStatus(id, disabled) {
    try {
      await api.patch(`/admin/users/${id}/status`, { disabled });
      showToast(disabled ? "User disabled" : "User re-enabled", "success");
      loadUsers();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update status", "error");
    }
  }

  async function toggleUserAttempts(id) {
    if (expandedUserId === id) {
      setExpandedUserId(null);
      return;
    }
    setExpandedUserId(id);
    try {
      const res = await api.get(`/admin/users/${id}/attempts`, { params: { limit: 5 } });
      setUserAttempts(res.data.items);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load attempts", "error");
    }
  }

  async function handleResolveFlag(id, status) {
    try {
      await api.patch(`/admin/flags/${id}`, { status });
      showToast(status === "resolved" ? "Flag resolved" : "Flag reopened", "success");
      loadFlags();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update flag", "error");
    }
  }

  function updateSettingsField(key, value) {
    setSettingsForm((f) => ({ ...f, [key]: value }));
  }

  async function saveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const payload = {
        adaptiveUpStreak: Number(settingsForm.adaptiveUpStreak),
        adaptiveDownStreak: Number(settingsForm.adaptiveDownStreak),
        defaultSessionSize: Number(settingsForm.defaultSessionSize),
        minSessionSize: Number(settingsForm.minSessionSize),
        maxSessionSize: Number(settingsForm.maxSessionSize),
        reviewIntervalDays: settingsForm.reviewIntervalDays,
      };
      const res = await api.put("/admin/settings", payload);
      setSettingsForm(res.data);
      showToast("Settings saved", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save settings", "error");
    } finally {
      setSavingSettings(false);
    }
  }

  if (!stats || !questionData) return <SkeletonPage />;

  const NAV_ITEMS = [
    { key: "overview", label: "Overview", icon: "grid", description: "Snapshot of platform health at a glance." },
    {
      key: "manage",
      label: editingId ? "Edit Question" : "Add Question",
      icon: "plus",
      description: editingId ? "Update the details of an existing question." : "Create a new question for the bank.",
    },
    {
      key: "list",
      label: "All Questions",
      icon: "layers",
      badge: stats.questionCount,
      description: "Search, edit, and remove questions in the bank.",
    },
    { key: "review", label: "Content Review", icon: "check", description: "Approve imported questions and company-tag suggestions." },
    { key: "import", label: "Bulk Import", icon: "upload", description: "Import many questions at once from CSV or JSON." },
    { key: "users", label: "Users", icon: "users", badge: stats.userCount, description: "Manage roles and account access." },
    { key: "analytics", label: "Analytics", icon: "trending-up", description: "Usage trends across every candidate." },
    {
      key: "flags",
      label: "Flags",
      icon: "flag",
      badge: flagsData && flagsStatus === "open" ? flagsData.total : undefined,
      description: "Review questions candidates have reported.",
    },
    { key: "quality", label: "Quality", icon: "shield", description: "Surface weak, unused, or duplicate questions." },
    { key: "settings", label: "Settings", icon: "settings", description: "Tune adaptive learning and session parameters." },
  ];
  const activeNavItem = NAV_ITEMS.find((i) => i.key === tab);

  return (
    <div className="page admin-page">
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-sidebar-brand">
            <p className="page-eyebrow">Control Center</p>
            <h1>Admin</h1>
          </div>
          <nav className="admin-nav">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={tab === item.key ? "admin-nav-item active" : "admin-nav-item"}
                onClick={() => setTab(item.key)}
              >
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
                {item.badge != null && <span className="admin-nav-badge">{item.badge}</span>}
              </button>
            ))}
          </nav>
        </aside>

        <div className="admin-content">
          <header className="admin-content-head">
            <p className="page-eyebrow">Control Center</p>
            <h1>{activeNavItem.label}</h1>
            <p className="page-sub">{activeNavItem.description}</p>
          </header>

          {tab === "overview" && (
            <>
              <div className="stat-row">
                <TiltCard>
                  <div className="stat-card">
                    <div className="stat-icon">
                      <Icon name="users" size={18} />
                    </div>
                    <span className="stat-value">{stats.userCount}</span>
                    <span className="stat-label">Users</span>
                  </div>
                </TiltCard>
                <TiltCard>
                  <div className="stat-card">
                    <div className="stat-icon">
                      <Icon name="layers" size={18} />
                    </div>
                    <span className="stat-value">{stats.questionCount}</span>
                    <span className="stat-label">Questions</span>
                  </div>
                </TiltCard>
                <TiltCard>
                  <div className="stat-card">
                    <div className="stat-icon">
                      <Icon name="check" size={18} />
                    </div>
                    <span className="stat-value">{stats.attemptCount}</span>
                    <span className="stat-label">Completed Attempts</span>
                  </div>
                </TiltCard>
              </div>

              <div className="admin-quick-grid">
                <button type="button" className="glass-panel admin-quick-card" onClick={() => setTab("flags")}>
                  <Icon name="flag" size={18} />
                  <span className="admin-quick-value">
                    {flagsData && flagsStatus === "open" ? flagsData.total : "…"}
                  </span>
                  <span className="stat-label">Open Flags</span>
                </button>
                <button type="button" className="glass-panel admin-quick-card" onClick={() => setTab("quality")}>
                  <Icon name="shield" size={18} />
                  <span className="admin-quick-value">
                    {quality ? quality.zeroAttemptTotal.toLocaleString() : "…"}
                  </span>
                  <span className="stat-label">Never Attempted</span>
                </button>
                <button type="button" className="glass-panel admin-quick-card" onClick={() => setTab("quality")}>
                  <Icon name="target" size={18} />
                  <span className="admin-quick-value">{quality ? quality.lowAccuracy.length : "…"}</span>
                  <span className="stat-label">Low-Accuracy Questions</span>
                </button>
                <button type="button" className="glass-panel admin-quick-card" onClick={() => setTab("analytics")}>
                  <Icon name="trending-up" size={18} />
                  <span className="admin-quick-value">{analytics ? `${analytics.completionRate}%` : "…"}</span>
                  <span className="stat-label">Completion Rate</span>
                </button>
              </div>

              <h2 className="section-title">Questions by Domain</h2>
              <ul className="recent-list">
                {stats.questionsByDomain.map((d) => (
                  <li key={d.domain} className="glass-panel recent-item">
                    <span>{d.domain}</span>
                    <span style={{ fontWeight: 700 }}>{d.count}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

      {tab === "manage" && (
        <form className="glass-panel admin-form-grid" onSubmit={handleSubmit}>
          <label>
            Domain
            <select value={form.domain} onChange={(e) => updateForm("domain", e.target.value)}>
              {DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select value={form.type} onChange={(e) => updateForm("type", e.target.value)}>
              <option value="mcq">MCQ</option>
              <option value="subjective">Subjective</option>
            </select>
          </label>
          <label>
            Difficulty
            <select value={form.difficulty} onChange={(e) => updateForm("difficulty", e.target.value)}>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label>
            Company Tags
            <TagInput value={form.companyTags} onChange={(tags) => updateForm("companyTags", tags)} />
          </label>
          <label className="full-width">
            Title
            <input value={form.title} onChange={(e) => updateForm("title", e.target.value)} required />
          </label>
          {form.type === "mcq" ? (
            <>
              {form.options.map((opt, i) => (
                <label key={i}>
                  Option {i + 1}
                  <input value={opt} onChange={(e) => updateOption(i, e.target.value)} />
                </label>
              ))}
              <label>
                Correct Option Index (0-based)
                <input
                  type="number"
                  min={0}
                  max={3}
                  value={form.correctOptionIndex}
                  onChange={(e) => updateForm("correctOptionIndex", e.target.value)}
                />
              </label>
              <label className="full-width">
                Explanation
                <textarea value={form.explanation} onChange={(e) => updateForm("explanation", e.target.value)} />
              </label>
            </>
          ) : (
            <label className="full-width">
              Model Answer
              <textarea value={form.modelAnswer} onChange={(e) => updateForm("modelAnswer", e.target.value)} />
            </label>
          )}
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary">
              {editingId ? "Update Question" : "Add Question"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      )}

      {tab === "list" && (
        <>
          <div className="toolbar">
            <div className="search-input">
              <Icon name="search" size={16} />
              <input
                placeholder="Search questions..."
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
              />
            </div>
            <select className="pill-select" value={listDomain} onChange={(e) => setListDomain(e.target.value)}>
              <option value="">All Domains</option>
              {DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              className="pill-select"
              value={listDifficulty}
              onChange={(e) => setListDifficulty(e.target.value)}
            >
              <option value="">All Difficulties</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {questionData.items.length === 0 ? (
            <div className="glass-panel empty-state">
              <p>No questions match your filters.</p>
            </div>
          ) : (
            <>
              <ul className="question-list">
                {questionData.items.map((q) => (
                  <li key={q._id} className="glass-panel question-item">
                    <div className="question-header" style={{ cursor: "default" }}>
                      <span className="badge">{q.domain}</span>
                      <span className={`badge badge-${q.difficulty}`}>{q.difficulty}</span>
                      <span className="question-title">{q.title}</span>
                      <div className="question-row-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => startEdit(q)}>
                          Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => setPendingDelete(q._id)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="pagination-row">
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={listPage <= 1}
                  onClick={() => setListPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span className="page-sub">
                  Page {questionData.page} of {questionData.totalPages} ({questionData.total.toLocaleString()} total)
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={listPage >= questionData.totalPages}
                  onClick={() => setListPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </>
      )}

      {tab === "import" && (
        <div className="glass-panel" style={{ padding: "1.5rem" }}>
          <div className="segmented" style={{ marginBottom: "1rem" }}>
            <button
              type="button"
              className={importFormat === "json" ? "segmented-btn active" : "segmented-btn"}
              onClick={() => setImportFormat("json")}
            >
              JSON
            </button>
            <button
              type="button"
              className={importFormat === "csv" ? "segmented-btn active" : "segmented-btn"}
              onClick={() => setImportFormat("csv")}
            >
              CSV
            </button>
          </div>

          <label>
            Upload a file (optional)
            <input type="file" accept=".json,.csv,text/csv,application/json" onChange={handleFileChange} />
          </label>

          <label style={{ marginTop: "1rem", display: "block" }}>
            Or paste {importFormat.toUpperCase()} content
            <textarea
              rows={10}
              value={importContent}
              onChange={(e) => setImportContent(e.target.value)}
              placeholder={importFormat === "csv" ? SAMPLE_CSV : SAMPLE_JSON}
              style={{ fontFamily: "monospace", fontSize: "0.82rem" }}
            />
          </label>

          <p className="page-sub" style={{ margin: "0.5rem 0 1rem" }}>
            {importFormat === "csv"
              ? "Header row required. Use ; to separate multiple companyTags or options within a cell."
              : "Either a bare array of questions or { \"questions\": [...] }."}
          </p>

          <div className="admin-form-actions">
            <button className="btn btn-primary" onClick={handleImport} disabled={importing}>
              {importing ? "Importing..." : "Import Questions"}
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => setImportContent(importFormat === "csv" ? SAMPLE_CSV : SAMPLE_JSON)}
            >
              Fill Sample
            </button>
          </div>

          {importResult && (
            <div style={{ marginTop: "1.25rem" }}>
              <p>
                <strong className="correct">{importResult.inserted} inserted</strong>
                {importResult.failed.length > 0 && (
                  <span className="incorrect"> · {importResult.failed.length} failed</span>
                )}
              </p>
              {importResult.failed.length > 0 && (
                <ul className="recent-list">
                  {importResult.failed.map((f, i) => (
                    <li key={i} className="glass-panel recent-item">
                      <span>Row {f.row}</span>
                      <span style={{ color: "var(--danger)" }}>{f.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "users" && (
        <>
          <div className="toolbar">
            <div className="search-input">
              <Icon name="search" size={16} />
              <input
                placeholder="Search users..."
                value={usersSearch}
                onChange={(e) => setUsersSearch(e.target.value)}
              />
            </div>
            <select className="pill-select" value={usersRole} onChange={(e) => setUsersRole(e.target.value)}>
              <option value="">All Roles</option>
              <option value="candidate">Candidate</option>
              <option value="admin">Admin</option>
            </select>
            <select className="pill-select" value={usersStatus} onChange={(e) => setUsersStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="enabled">Enabled</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          {!usersData ? (
            <div className="glass-panel empty-state">
              <p>Loading...</p>
            </div>
          ) : usersData.items.length === 0 ? (
            <div className="glass-panel empty-state">
              <p>No users match your search.</p>
            </div>
          ) : (
            <>
              <ul className="question-list">
                {usersData.items.map((u) => {
                  const isSelf = u._id === currentUser.id;
                  return (
                    <li key={u._id} className="glass-panel question-item">
                      <div className="question-header" style={{ cursor: "default" }}>
                        <span className="badge">{u.role}</span>
                        {u.disabled && (
                          <span className="badge" style={{ color: "var(--danger)" }}>
                            disabled
                          </span>
                        )}
                        <span className="question-title">
                          {u.name} <span className="page-sub">({u.email})</span>
                        </span>
                        <div className="question-row-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => toggleUserAttempts(u._id)}>
                            Attempts
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            disabled={isSelf}
                            title={isSelf ? "You cannot change your own role" : undefined}
                            onClick={() => changeUserRole(u._id, u.role === "admin" ? "candidate" : "admin")}
                          >
                            Make {u.role === "admin" ? "Candidate" : "Admin"}
                          </button>
                          <button
                            className={u.disabled ? "btn btn-primary btn-sm" : "btn btn-danger btn-sm"}
                            disabled={isSelf}
                            title={isSelf ? "You cannot disable your own account" : undefined}
                            onClick={() => changeUserStatus(u._id, !u.disabled)}
                          >
                            {u.disabled ? "Enable" : "Disable"}
                          </button>
                        </div>
                      </div>
                      {expandedUserId === u._id && (
                        <div className="question-detail">
                          {!userAttempts ? (
                            <p className="page-sub">Loading...</p>
                          ) : userAttempts.length === 0 ? (
                            <p className="page-sub">No attempts yet.</p>
                          ) : (
                            <ul className="recent-list">
                              {userAttempts.map((a) => (
                                <li key={a._id} className="glass-panel recent-item">
                                  <span>
                                    <strong>{a.domain}</strong>{" "}
                                    <span className="page-sub">{a.mode || "standard"}</span>
                                  </span>
                                  <span className={a.score >= 60 ? "correct" : "incorrect"}>{a.score}%</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <div className="pagination-row">
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={usersPage <= 1}
                  onClick={() => setUsersPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span className="page-sub">
                  Page {usersData.page} of {usersData.totalPages} ({usersData.total} total)
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={usersPage >= usersData.totalPages}
                  onClick={() => setUsersPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </>
      )}

      {tab === "analytics" &&
        (!analytics ? (
          <div className="glass-panel empty-state">
            <p>Loading...</p>
          </div>
        ) : (
          <>
            <div className="stat-row">
              <TiltCard>
                <div className="stat-card">
                  <div className="stat-icon">
                    <Icon name="check" size={18} />
                  </div>
                  <span className="stat-value">{analytics.completionRate}%</span>
                  <span className="stat-label">Completion Rate</span>
                </div>
              </TiltCard>
              <TiltCard>
                <div className="stat-card">
                  <div className="stat-icon">
                    <Icon name="target" size={18} />
                  </div>
                  <span className="stat-value">{analytics.totalStarted}</span>
                  <span className="stat-label">Sessions Started</span>
                </div>
              </TiltCard>
              <TiltCard>
                <div className="stat-card">
                  <div className="stat-icon">
                    <Icon name="trending-up" size={18} />
                  </div>
                  <span className="stat-value">{analytics.totalCompleted}</span>
                  <span className="stat-label">Sessions Completed</span>
                </div>
              </TiltCard>
            </div>

            <h2 className="section-title">Attempts (Last 30 Days)</h2>
            {analytics.attemptsPerDay.length === 0 ? (
              <div className="glass-panel empty-state">
                <p>No attempts in the last 30 days.</p>
              </div>
            ) : (
              <div className="glass-panel" style={{ padding: "1.5rem 1.25rem 0.5rem" }}>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={analytics.attemptsPerDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="date" stroke="var(--chart-axis)" fontSize={10} />
                    <YAxis stroke="var(--chart-axis)" fontSize={12} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                    <Bar dataKey="count" fill="var(--accent-indigo)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <h2 className="section-title">Domain Breakdown (All Users)</h2>
            <ul className="recent-list">
              {analytics.domainBreakdown.map((d) => (
                <li key={d.domain} className="glass-panel recent-item">
                  <span>{d.domain}</span>
                  <span>
                    {d.count} attempts · {d.avgScore}% avg
                  </span>
                </li>
              ))}
            </ul>

            <h2 className="section-title">Active Users (Last 7 Days)</h2>
            {analytics.activeUsersPerDay.length === 0 ? (
              <div className="glass-panel empty-state">
                <p>No activity in the last 7 days.</p>
              </div>
            ) : (
              <div className="glass-panel" style={{ padding: "1.5rem 1.25rem 0.5rem" }}>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={analytics.activeUsersPerDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="date" stroke="var(--chart-axis)" fontSize={10} />
                    <YAxis stroke="var(--chart-axis)" fontSize={12} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                    <Bar dataKey="count" fill="var(--accent-cyan)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </>
        ))}

      {tab === "review" && <ContentReview onChanged={loadStats} />}

      {tab === "flags" && (
        <>
          <div className="segmented" style={{ marginBottom: "1rem" }}>
            <button
              type="button"
              className={flagsStatus === "open" ? "segmented-btn active" : "segmented-btn"}
              onClick={() => {
                setFlagsStatus("open");
                setFlagsPage(1);
              }}
            >
              Open
            </button>
            <button
              type="button"
              className={flagsStatus === "resolved" ? "segmented-btn active" : "segmented-btn"}
              onClick={() => {
                setFlagsStatus("resolved");
                setFlagsPage(1);
              }}
            >
              Resolved
            </button>
          </div>
          {!flagsData ? (
            <div className="glass-panel empty-state">
              <p>Loading...</p>
            </div>
          ) : flagsData.items.length === 0 ? (
            <div className="glass-panel empty-state">
              <p>No {flagsStatus} flags.</p>
            </div>
          ) : (
            <>
              <ul className="question-list">
                {flagsData.items.map((f) => (
                  <li key={f._id} className="glass-panel question-item">
                    <div className="question-header" style={{ cursor: "default" }}>
                      {f.question && <span className="badge">{f.question.domain}</span>}
                      <span className="question-title">{f.question?.title || "(question deleted)"}</span>
                      <div className="question-row-actions">
                        {f.question && (
                          <button className="btn btn-ghost btn-sm" onClick={() => editQuestionById(f.question._id)}>
                            Edit Question
                          </button>
                        )}
                        {flagsStatus === "open" ? (
                          <button className="btn btn-primary btn-sm" onClick={() => handleResolveFlag(f._id, "resolved")}>
                            Resolve
                          </button>
                        ) : (
                          <button className="btn btn-ghost btn-sm" onClick={() => handleResolveFlag(f._id, "open")}>
                            Reopen
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="question-detail">
                      <p>
                        <em>Reason:</em> {f.reason}
                      </p>
                      <p className="page-sub">
                        Reported by {f.user?.name || "unknown"} · {new Date(f.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="pagination-row">
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={flagsPage <= 1}
                  onClick={() => setFlagsPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span className="page-sub">
                  Page {flagsData.page} of {flagsData.totalPages} ({flagsData.total} total)
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={flagsPage >= flagsData.totalPages}
                  onClick={() => setFlagsPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </>
      )}

      {tab === "quality" &&
        (!quality ? (
          <div className="glass-panel empty-state">
            <p>Loading...</p>
          </div>
        ) : (
          <>
            <h2 className="section-title">
              Never Attempted ({quality.zeroAttemptTotal.toLocaleString()} total, showing first 50)
            </h2>
            {quality.zeroAttempt.length === 0 ? (
              <div className="glass-panel empty-state">
                <p>Every question has been attempted at least once.</p>
              </div>
            ) : (
              <ul className="question-list">
                {quality.zeroAttempt.map((q) => (
                  <li key={q._id} className="glass-panel question-item">
                    <div className="question-header" style={{ cursor: "default" }}>
                      <span className="badge">{q.domain}</span>
                      <span className={`badge badge-${q.difficulty}`}>{q.difficulty}</span>
                      <span className="question-title">{q.title}</span>
                      <button className="btn btn-ghost btn-sm" onClick={() => editQuestionById(q._id)}>
                        Edit
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <h2 className="section-title">Low Accuracy (&lt;30%, 3+ attempts)</h2>
            {quality.lowAccuracy.length === 0 ? (
              <div className="glass-panel empty-state">
                <p>No suspiciously low-accuracy questions found.</p>
              </div>
            ) : (
              <ul className="question-list">
                {quality.lowAccuracy.map((q) => (
                  <li key={q.questionId} className="glass-panel question-item">
                    <div className="question-header" style={{ cursor: "default" }}>
                      <span className="badge">{q.domain}</span>
                      <span className="question-title">{q.title}</span>
                      <span className="incorrect" style={{ fontWeight: 700 }}>
                        {q.accuracyPct}% ({q.correct}/{q.total})
                      </span>
                      <button className="btn btn-ghost btn-sm" onClick={() => editQuestionById(q.questionId)}>
                        Edit
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <h2 className="section-title">Duplicate Titles</h2>
            <p className="page-sub" style={{ marginBottom: "0.75rem" }}>
              Many duplicates here are intentional — the seed data tags the same canonical question to multiple
              companies as separate documents.
            </p>
            {quality.duplicateTitles.length === 0 ? (
              <div className="glass-panel empty-state">
                <p>No duplicate titles found.</p>
              </div>
            ) : (
              <ul className="recent-list">
                {quality.duplicateTitles.map((d, i) => (
                  <li key={i} className="glass-panel recent-item">
                    <span>{d.title}</span>
                    <span style={{ fontWeight: 700 }}>{d.count}×</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        ))}

      {tab === "settings" &&
        (!settingsForm ? (
          <div className="glass-panel empty-state">
            <p>Loading...</p>
          </div>
        ) : (
          <form className="glass-panel admin-form-grid" onSubmit={saveSettings}>
            <label>
              Adaptive Up Streak
              <input
                type="number"
                min={1}
                value={settingsForm.adaptiveUpStreak}
                onChange={(e) => updateSettingsField("adaptiveUpStreak", e.target.value)}
              />
            </label>
            <label>
              Adaptive Down Streak
              <input
                type="number"
                min={1}
                value={settingsForm.adaptiveDownStreak}
                onChange={(e) => updateSettingsField("adaptiveDownStreak", e.target.value)}
              />
            </label>
            <label>
              Default Session Size
              <input
                type="number"
                min={1}
                value={settingsForm.defaultSessionSize}
                onChange={(e) => updateSettingsField("defaultSessionSize", e.target.value)}
              />
            </label>
            <label>
              Min Session Size
              <input
                type="number"
                min={1}
                value={settingsForm.minSessionSize}
                onChange={(e) => updateSettingsField("minSessionSize", e.target.value)}
              />
            </label>
            <label>
              Max Session Size
              <input
                type="number"
                min={1}
                value={settingsForm.maxSessionSize}
                onChange={(e) => updateSettingsField("maxSessionSize", e.target.value)}
              />
            </label>
            <label className="full-width">
              Review Interval Days (comma separated, Leitner box progression)
              <input
                value={settingsForm.reviewIntervalDays.join(", ")}
                onChange={(e) =>
                  updateSettingsField(
                    "reviewIntervalDays",
                    e.target.value
                      .split(",")
                      .map((s) => Number(s.trim()))
                      .filter((n) => !Number.isNaN(n))
                  )
                }
              />
            </label>
            <div className="admin-form-actions">
              <button type="submit" className="btn btn-primary" disabled={savingSettings}>
                {savingSettings ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>
        ))}
        </div>
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete question?"
        message="This will permanently remove the question from the bank. This can't be undone."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
