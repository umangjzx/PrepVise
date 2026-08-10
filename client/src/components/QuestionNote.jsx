import { useEffect, useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";

export default function QuestionNote({ questionId }) {
  const { showToast } = useToast();
  const [text, setText] = useState("");
  const [saved, setSaved] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/notes/${questionId}`)
      .then((res) => {
        if (cancelled) return;
        const value = res.data?.text || "";
        setText(value);
        setSaved(value);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, [questionId]);

  async function save() {
    setSaving(true);
    try {
      await api.put(`/notes/${questionId}`, { text });
      setSaved(text);
      showToast("Note saved", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save note", "error");
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return null;

  return (
    <div className="question-note" onClick={(e) => e.stopPropagation()}>
      <textarea
        rows={2}
        placeholder="Add a personal note..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {text !== saved && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save Note"}
        </button>
      )}
    </div>
  );
}
