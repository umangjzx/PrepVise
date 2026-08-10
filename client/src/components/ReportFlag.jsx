import { useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import Icon from "./Icon";

export default function ReportFlag({ questionId }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submit() {
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/questions/${questionId}/flag`, { reason: reason.trim() });
      setSubmitted(true);
      setOpen(false);
      showToast("Thanks — this question was reported for review", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to report question", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <span className="page-sub" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
        <Icon name="check" size={13} /> Reported
      </span>
    );
  }

  return (
    <div onClick={(e) => e.stopPropagation()}>
      {open ? (
        <div className="report-flag-form">
          <input
            placeholder="What's wrong with this question?"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <button type="button" className="btn btn-ghost btn-sm" onClick={submit} disabled={submitting}>
            {submitting ? "Sending..." : "Send"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
          <Icon name="x" size={12} /> Report Issue
        </button>
      )}
    </div>
  );
}
