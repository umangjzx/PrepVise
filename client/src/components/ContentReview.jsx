import { useEffect, useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";

// Admin review queue for imported/LLM-generated questions and user-suggested
// company tags. Nothing here reaches candidates until an admin approves it.
export default function ContentReview({ onChanged }) {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [tags, setTags] = useState(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(null);

  function load(p = page) {
    api.get("/admin/candidates", { params: { status: "pending", page: p, limit: 10 } }).then((r) => setData(r.data));
    api.get("/admin/company-tags", { params: { status: "pending", limit: 50 } }).then((r) => setTags(r.data));
  }

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  async function review(id, action) {
    setBusy(id);
    try {
      await api.patch(`/admin/candidates/${id}`, { action });
      showToast(action === "approve" ? "Approved and added to the question bank" : "Rejected", "success");
      load(page);
      if (action === "approve" && onChanged) onChanged();
    } catch (err) {
      showToast(err.response?.data?.message || "Review failed", "error");
    } finally {
      setBusy(null);
    }
  }

  async function reviewTag(id, action) {
    setBusy(id);
    try {
      await api.patch(`/admin/company-tags/${id}`, { action });
      load(page);
    } catch (err) {
      showToast(err.response?.data?.message || "Review failed", "error");
    } finally {
      setBusy(null);
    }
  }

  async function runImport() {
    try {
      const res = await api.post("/admin/import", {});
      showToast(res.data.message, "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not start import", "error");
    }
  }

  return (
    <>
      <div className="glass-panel" style={{ padding: "1rem", marginBottom: "1rem" }}>
        <p style={{ margin: 0 }}>
          Questions imported from Stack Overflow, and questions an LLM wrote from MDN pages, wait here until you approve
          them. Approved items keep their source link and licence so candidates see attribution.
        </p>
        <button className="btn btn-ghost btn-sm" style={{ marginTop: "0.75rem" }} onClick={runImport}>
          Run import now
        </button>
      </div>

      <h3 style={{ margin: "0 0 0.5rem" }}>Imported questions {data ? `(${data.pendingTotal} pending)` : ""}</h3>
      {!data ? (
        <div className="glass-panel empty-state"><p>Loading...</p></div>
      ) : data.items.length === 0 ? (
        <div className="glass-panel empty-state"><p>Nothing waiting for review.</p></div>
      ) : (
        <>
          <ul className="question-list">
            {data.items.map((c) => (
              <li key={c._id} className="glass-panel question-item">
                <div className="question-header" style={{ cursor: "default" }}>
                  <span className="badge">{c.domain}</span>
                  <span className={`badge badge-${c.difficulty}`}>{c.difficulty}</span>
                  <span className="question-title">{c.title}</span>
                  <div className="question-row-actions">
                    <button className="btn btn-primary btn-sm" disabled={busy === c._id} onClick={() => review(c._id, "approve")}>
                      Approve
                    </button>
                    <button className="btn btn-ghost btn-sm" disabled={busy === c._id} onClick={() => review(c._id, "reject")}>
                      Reject
                    </button>
                  </div>
                </div>
                <div className="question-detail">
                  {c.type === "mcq" ? (
                    <ol type="A">
                      {c.options.map((o, i) => (
                        <li key={i} style={{ fontWeight: i === c.correctOptionIndex ? 700 : 400 }}>{o}</li>
                      ))}
                    </ol>
                  ) : (
                    <pre style={{ whiteSpace: "pre-wrap", maxHeight: 220, overflow: "auto" }}>{c.modelAnswer}</pre>
                  )}
                  {c.explanation && <p className="explanation">{c.explanation}</p>}
                  <p className="page-sub">
                    Source: <a href={c.sourceUrl} target="_blank" rel="noreferrer">{c.source}</a> · {c.license}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="pagination-row">
            <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span className="page-sub">Page {data.page} of {data.totalPages}</span>
            <button className="btn btn-ghost btn-sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </>
      )}

      <h3 style={{ margin: "1.5rem 0 0.5rem" }}>Company tag suggestions {tags ? `(${tags.total})` : ""}</h3>
      {!tags ? null : tags.items.length === 0 ? (
        <div className="glass-panel empty-state"><p>No pending suggestions.</p></div>
      ) : (
        <ul className="question-list">
          {tags.items.map((s) => (
            <li key={s._id} className="glass-panel question-item">
              <div className="question-header" style={{ cursor: "default" }}>
                <span className="badge">{s.tag}</span>
                <span className="question-title">{s.question?.title || "(question deleted)"}</span>
                <div className="question-row-actions">
                  <button className="btn btn-primary btn-sm" disabled={busy === s._id} onClick={() => reviewTag(s._id, "approve")}>Approve</button>
                  <button className="btn btn-ghost btn-sm" disabled={busy === s._id} onClick={() => reviewTag(s._id, "reject")}>Reject</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
