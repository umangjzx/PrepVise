import { useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import Icon from "./Icon";

export default function AddToDeck({ questionId }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [decks, setDecks] = useState(null);
  const [newDeckName, setNewDeckName] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggleOpen(e) {
    e.stopPropagation();
    const next = !open;
    setOpen(next);
    if (next && !decks) {
      try {
        const res = await api.get("/decks");
        setDecks(res.data);
      } catch (err) {
        setOpen(false);
        showToast(err.response?.data?.message || "Failed to load your decks", "error");
      }
    }
  }

  async function addToDeck(deckId, e) {
    e.stopPropagation();
    setBusy(true);
    try {
      await api.post(`/decks/${deckId}/questions`, { questionId });
      showToast("Added to deck", "success");
      setOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to add to deck", "error");
    } finally {
      setBusy(false);
    }
  }

  async function createAndAdd(e) {
    e.stopPropagation();
    if (!newDeckName.trim()) return;
    setBusy(true);
    try {
      const res = await api.post("/decks", { name: newDeckName.trim() });
      await api.post(`/decks/${res.data._id}/questions`, { questionId });
      showToast(`Added to new deck "${newDeckName.trim()}"`, "success");
      setNewDeckName("");
      setOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to create deck", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="add-to-deck" onClick={(e) => e.stopPropagation()}>
      <button type="button" className="btn btn-ghost btn-sm" onClick={toggleOpen}>
        <Icon name="briefcase" size={12} /> Deck
      </button>
      {open && (
        <div className="deck-dropdown">
          {decks === null ? (
            <p className="page-sub">Loading...</p>
          ) : (
            <>
              {decks.length === 0 && <p className="page-sub">No decks yet.</p>}
              {decks.map((d) => (
                <button
                  type="button"
                  key={d._id}
                  disabled={busy}
                  onClick={(e) => addToDeck(d._id, e)}
                >
                  {d.name} ({d.questionCount})
                </button>
              ))}
              <div className="deck-dropdown-new">
                <input
                  placeholder="New deck name"
                  value={newDeckName}
                  onChange={(e) => setNewDeckName(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                />
                <button type="button" disabled={busy} onClick={createAndAdd}>
                  Add
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
