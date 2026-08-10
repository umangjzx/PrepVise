import { useEffect, useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { SkeletonPage } from "../components/Skeleton";
import Icon from "../components/Icon";
import QuestionNote from "../components/QuestionNote";
import ReportFlag from "../components/ReportFlag";

export default function Review() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [grading, setGrading] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  function load(page = 1) {
    api
      .get("/reviews/due", { params: { page, limit: 20 } })
      .then((res) => {
        setData(res.data);
        setIndex(0);
        setRevealed(false);
      })
      .catch((err) => showToast(err.response?.data?.message || "Failed to load review queue", "error"));
  }

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function grade(result) {
    const current = data.items[index];
    setGrading(true);
    try {
      const res = await api.post(`/reviews/${current.question._id}/grade`, { result });
      (res.data.newAchievements || []).forEach((a) => showToast(`🏆 Achievement unlocked: ${a.label}`, "success"));
      setCompletedCount((c) => c + 1);
      if (index + 1 < data.items.length) {
        setIndex((i) => i + 1);
        setRevealed(false);
      } else if (data.page < data.totalPages) {
        load(data.page + 1);
      } else {
        setData((d) => ({ ...d, items: [] }));
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to grade review item", "error");
    } finally {
      setGrading(false);
    }
  }

  if (!data) return <SkeletonPage />;

  const current = data.items[index];

  return (
    <div className="page">
      <p className="page-eyebrow">Spaced Repetition</p>
      <div className="page-heading-row">
        <h1>Review Queue</h1>
        <span className="page-sub">
          {data.items.length === 0 ? "All caught up" : `${data.total} due`}
          {completedCount > 0 ? ` · ${completedCount} reviewed this session` : ""}
        </span>
      </div>

      {!current ? (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">
            <Icon name="check" size={26} />
          </div>
          <p>Nothing due for review right now. Bookmark questions or take mock interviews to build your queue.</p>
        </div>
      ) : (
        <div className="glass-panel question-item" style={{ maxWidth: 640, margin: "0 auto" }}>
          <div className="question-header" style={{ cursor: "default" }}>
            <span className="badge">{current.question.domain}</span>
            <span className={`badge badge-${current.question.difficulty}`}>{current.question.difficulty}</span>
            <span style={{ marginLeft: "auto", color: "var(--text-muted)", fontSize: "0.8rem" }}>
              Box {current.box}
            </span>
          </div>
          <p className="question-title" style={{ margin: "1rem 0" }}>
            {current.question.title}
          </p>

          {revealed ? (
            <div className="question-detail" style={{ borderTop: "none", paddingTop: 0 }}>
              {current.question.type === "mcq" ? (
                <ol type="A">
                  {current.question.options.map((opt, i) => (
                    <li key={i} style={{ fontWeight: i === current.question.correctOptionIndex ? 700 : 400 }}>
                      {opt}
                    </li>
                  ))}
                </ol>
              ) : (
                <p>
                  <em>Model answer:</em> {current.question.modelAnswer}
                </p>
              )}
              {current.question.explanation && <p className="explanation">{current.question.explanation}</p>}

              <div style={{ marginTop: "0.75rem" }}>
                <ReportFlag questionId={current.question._id} />
              </div>
              <QuestionNote questionId={current.question._id} />

              <div className="admin-form-actions" style={{ marginTop: "1.25rem" }}>
                <button className="btn btn-primary" disabled={grading} onClick={() => grade("correct")}>
                  Got it right
                </button>
                <button className="btn btn-danger" disabled={grading} onClick={() => grade("wrong")}>
                  Got it wrong
                </button>
              </div>
            </div>
          ) : (
            <button className="btn btn-ghost" onClick={() => setRevealed(true)}>
              Show Answer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
