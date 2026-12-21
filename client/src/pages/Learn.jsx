import { useEffect, useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { DOMAINS } from "../constants";

// Teaching material: attributed excerpts of openly licensed docs (MDN) with a
// link back to the full page.
export default function Learn() {
  const { showToast } = useToast();
  const [items, setItems] = useState(null);
  const [domain, setDomain] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(null);
  const [detail, setDetail] = useState({});

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      const params = {};
      if (domain) params.domain = domain;
      if (search.trim()) params.search = search.trim();
      api
        .get("/materials", { params })
        .then((r) => !cancelled && setItems(r.data.items))
        .catch((err) => !cancelled && showToast(err.response?.data?.message || "Failed to load materials", "error"));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain, search]);

  async function toggle(id) {
    if (open === id) return setOpen(null);
    setOpen(id);
    if (!detail[id]) {
      try {
        const r = await api.get(`/materials/${id}`);
        setDetail((d) => ({ ...d, [id]: r.data }));
      } catch (err) {
        showToast(err.response?.data?.message || "Failed to load material", "error");
      }
    }
  }

  return (
    <div className="page">
      <p className="page-eyebrow">Learn</p>
      <h1>Study Material</h1>
      <p className="page-sub">Short excerpts from MDN Web Docs. Each links to the full page.</p>

      <div className="filters" style={{ display: "flex", gap: "0.5rem", margin: "1rem 0" }}>
        <input placeholder="Search topics..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={domain} onChange={(e) => setDomain(e.target.value)}>
          <option value="">All domains</option>
          {DOMAINS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {!items ? (
        <div className="glass-panel empty-state"><p>Loading...</p></div>
      ) : items.length === 0 ? (
        <div className="glass-panel empty-state">
          <p>No study material yet. An admin can load it with <code>npm run import mdn</code>.</p>
        </div>
      ) : (
        <ul className="question-list">
          {items.map((m) => (
            <li key={m._id} className="glass-panel question-item">
              <div className="question-header" onClick={() => toggle(m._id)} role="button" tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(m._id))}>
                <span className="badge">{m.domain}</span>
                <span className="question-title">{m.title}</span>
              </div>
              {open === m._id && (
                <div className="question-detail">
                  {detail[m._id] ? (
                    <>
                      <pre style={{ whiteSpace: "pre-wrap" }}>{detail[m._id].excerpt}</pre>
                      <p className="page-sub">
                        <a href={m.sourceUrl} target="_blank" rel="noreferrer">Read the full page on MDN</a>
                        {" · "}{m.attribution}
                      </p>
                    </>
                  ) : (
                    <p>Loading...</p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
