import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { SkeletonPage } from "../components/Skeleton";
import ConfirmDialog from "../components/ConfirmDialog";
import Icon from "../components/Icon";

export default function Decks() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [decks, setDecks] = useState(null);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [expandedDeck, setExpandedDeck] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  function load() {
    api
      .get("/decks")
      .then((res) => setDecks(res.data))
      .catch((err) => showToast(err.response?.data?.message || "Failed to load decks", "error"));
  }

  useEffect(load, []);

  async function createDeck(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await api.post("/decks", { name: newName.trim() });
      setNewName("");
      load();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to create deck", "error");
    } finally {
      setCreating(false);
    }
  }

  async function toggleExpand(deck) {
    if (expanded === deck._id) {
      setExpanded(null);
      return;
    }
    setExpanded(deck._id);
    try {
      const res = await api.get(`/decks/${deck._id}`);
      setExpandedDeck(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load deck", "error");
    }
  }

  async function removeQuestion(deckId, questionId) {
    await api.delete(`/decks/${deckId}/questions/${questionId}`);
    const res = await api.get(`/decks/${deckId}`);
    setExpandedDeck(res.data);
    load();
  }

  async function confirmDelete() {
    const id = pendingDelete;
    setPendingDelete(null);
    await api.delete(`/decks/${id}`);
    showToast("Deck deleted", "success");
    if (expanded === id) setExpanded(null);
    load();
  }

  if (!decks) return <SkeletonPage />;

  return (
    <div className="page">
      <p className="page-eyebrow">Custom Collections</p>
      <div className="page-heading-row">
        <h1>My Decks</h1>
      </div>

      <form className="toolbar" onSubmit={createDeck}>
        <div className="search-input">
          <Icon name="grid" size={16} />
          <input placeholder="New deck name..." value={newName} onChange={(e) => setNewName(e.target.value)} />
        </div>
        <button className="btn btn-primary" type="submit" disabled={creating}>
          {creating ? "Creating..." : "Create Deck"}
        </button>
      </form>

      {decks.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">
            <Icon name="grid" size={26} />
          </div>
          <p>No decks yet. Create one, then add questions from the Question Bank.</p>
        </div>
      ) : (
        <ul className="question-list">
          {decks.map((d) => (
            <li key={d._id} className="glass-panel question-item">
              <div className="question-header" onClick={() => toggleExpand(d)}>
                <span className="question-title">{d.name}</span>
                <span className="badge">{d.questionCount} questions</span>
                {d.questionCount > 0 && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/interview?deckId=${d._id}`);
                    }}
                  >
                    Practice
                  </button>
                )}
                <button
                  className="btn btn-danger btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPendingDelete(d._id);
                  }}
                >
                  Delete
                </button>
                <Icon
                  name="chevron-down"
                  size={16}
                  className={expanded === d._id ? "question-chevron open" : "question-chevron"}
                />
              </div>
              {expanded === d._id && (
                <div className="question-detail">
                  {!expandedDeck || expandedDeck._id !== d._id ? (
                    <p className="page-sub">Loading...</p>
                  ) : expandedDeck.questionIds.length === 0 ? (
                    <p className="page-sub">No questions in this deck yet.</p>
                  ) : (
                    <ul className="recent-list">
                      {expandedDeck.questionIds.map((q) => (
                        <li key={q._id} className="glass-panel recent-item">
                          <span>
                            <span className="badge">{q.domain}</span> {q.title}
                          </span>
                          <button className="btn btn-ghost btn-sm" onClick={() => removeQuestion(d._id, q._id)}>
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete deck?"
        message="This removes the deck. Questions themselves are not affected."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
