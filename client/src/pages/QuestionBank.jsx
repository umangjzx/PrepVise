import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { SkeletonPage } from "../components/Skeleton";
import Icon from "../components/Icon";
import QuestionNote from "../components/QuestionNote";
import ReportFlag from "../components/ReportFlag";
import AddToDeck from "../components/AddToDeck";
import { DOMAINS, DIFFICULTIES } from "../constants";

const PAGE_SIZE = 20;

export default function QuestionBank() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({
    domain: "",
    difficulty: "",
    companyTag: searchParams.get("companyTag") || "",
  });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(null);
  const [aiExplaining, setAiExplaining] = useState({});
  const [aiExplanations, setAiExplanations] = useState({});

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [filters, debouncedSearch, sort]);

  useEffect(() => {
    let cancelled = false;
    async function loadQuestions() {
      try {
        const params = {
          ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
          page,
          limit: PAGE_SIZE,
        };
        if (debouncedSearch) params.search = debouncedSearch;
        const res = await api.get("/questions", { params });
        if (!cancelled) setData(res.data);
      } catch (err) {
        if (!cancelled) showToast(err.response?.data?.message || "Failed to load questions", "error");
      }
    }
    loadQuestions();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, debouncedSearch, sort, page]);

  async function toggleBookmark(id) {
    try {
      await api.post(`/questions/${id}/bookmark`);
      setData((d) => ({
        ...d,
        items: d.items.map((q) => (q._id === id ? { ...q, isBookmarked: !q.isBookmarked } : q)),
      }));
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update bookmark", "error");
    }
  }

  function toggleExpanded(id) {
    setExpanded((current) => (current === id ? null : id));
  }

  async function suggestCompany(id) {
    const tag = window.prompt("Which company asked this question?");
    if (!tag || !tag.trim()) return;
    try {
      const res = await api.post(`/questions/${id}/company-tags`, { tag: tag.trim() });
      showToast(res.data.message, "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not submit suggestion", "error");
    }
  }

  async function aiExplain(id) {
    setAiExplaining((g) => ({ ...g, [id]: true }));
    try {
      const res = await api.post(`/questions/${id}/ai-explain`, {}, { timeout: 30000 });
      setAiExplanations((e) => ({ ...e, [id]: res.data.explanation }));
    } catch (err) {
      showToast(err.response?.data?.message || "AI explanation failed", "error");
    } finally {
      setAiExplaining((g) => ({ ...g, [id]: false }));
    }
  }

  if (!data) return <SkeletonPage />;

  const items = [...data.items];
  if (sort === "difficulty-asc") {
    const rank = { easy: 0, medium: 1, hard: 2 };
    items.sort((a, b) => rank[a.difficulty] - rank[b.difficulty]);
  } else if (sort === "difficulty-desc") {
    const rank = { easy: 0, medium: 1, hard: 2 };
    items.sort((a, b) => rank[b.difficulty] - rank[a.difficulty]);
  }

  return (
    <div className="page">
      <p className="page-eyebrow">Practice</p>
      <div className="page-heading-row">
        <h1>Question Bank</h1>
        <span className="page-sub">{data.total.toLocaleString()} questions</span>
      </div>

      <div className="toolbar">
        <div className="search-input">
          <Icon name="search" size={16} />
          <input
            placeholder="Search questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="pill-select"
          value={filters.domain}
          onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value }))}
        >
          <option value="">All Domains</option>
          {DOMAINS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          className="pill-select"
          value={filters.difficulty}
          onChange={(e) => setFilters((f) => ({ ...f, difficulty: e.target.value }))}
        >
          <option value="">All Difficulties</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <input
          className="pill-select"
          style={{ maxWidth: 160 }}
          placeholder="Company tag"
          value={filters.companyTag}
          onChange={(e) => setFilters((f) => ({ ...f, companyTag: e.target.value }))}
        />
        <select className="pill-select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="difficulty-asc">Difficulty: Easy → Hard</option>
          <option value="difficulty-desc">Difficulty: Hard → Easy</option>
        </select>
      </div>

      {items.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">
            <Icon name="search" size={26} />
          </div>
          <p>No questions match your filters.</p>
        </div>
      ) : (
        <>
          <ul className="question-list">
            {items.map((q) => (
              <li key={q._id} className="glass-panel question-item">
                <div
                  className="question-header"
                  role="button"
                  tabIndex={0}
                  aria-expanded={expanded === q._id}
                  onClick={() => toggleExpanded(q._id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleExpanded(q._id);
                    }
                  }}
                >
                  <span className="badge">{q.domain}</span>
                  <span className={`badge badge-${q.difficulty}`}>{q.difficulty}</span>
                  <span className="question-title">{q.title}</span>
                  <AddToDeck questionId={q._id} />
                  <button
                    className={q.isBookmarked ? "bookmark-btn active" : "bookmark-btn"}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBookmark(q._id);
                    }}
                  >
                    {q.isBookmarked ? "★ Bookmarked" : "☆ Bookmark"}
                  </button>
                  <Icon name="chevron-down" size={16} className={expanded === q._id ? "question-chevron open" : "question-chevron"} />
                </div>
                {expanded === q._id && (
                  <div className="question-detail">
                    {q.type === "mcq" ? (
                      <ol type="A">
                        {q.options.map((opt, i) => (
                          <li key={i} style={{ fontWeight: i === q.correctOptionIndex ? 700 : 400 }}>
                            {opt}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p>
                        <em>Model answer:</em> {q.modelAnswer}
                      </p>
                    )}
                    {q.explanation && <p className="explanation">{q.explanation}</p>}
                    {aiExplanations[q._id] ? (
                      <p className="explanation">✨ {aiExplanations[q._id]}</p>
                    ) : (
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{ marginTop: "0.5rem" }}
                        disabled={aiExplaining[q._id]}
                        onClick={() => aiExplain(q._id)}
                      >
                        {aiExplaining[q._id] ? "Explaining..." : "✨ AI Explain"}
                      </button>
                    )}
                    {q.source && (
                      <p className="page-sub" style={{ marginTop: "0.5rem" }}>
                        Source:{" "}
                        <a href={q.sourceUrl} target="_blank" rel="noreferrer">{q.attribution || q.source}</a>
                        {q.license && !q.attribution ? ` (${q.license})` : ""}
                      </p>
                    )}
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ marginTop: "0.5rem" }}
                      onClick={() => suggestCompany(q._id)}
                    >
                      Suggest a company tag
                    </button>
                    <div style={{ marginTop: "0.75rem" }}>
                      <ReportFlag questionId={q._id} />
                    </div>
                    <QuestionNote questionId={q._id} />
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="pagination-row">
            <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span className="page-sub">
              Page {data.page} of {data.totalPages}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
