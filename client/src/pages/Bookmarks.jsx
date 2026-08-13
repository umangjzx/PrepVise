import { useEffect, useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { SkeletonPage } from "../components/Skeleton";
import Icon from "../components/Icon";

export default function Bookmarks() {
  const { showToast } = useToast();
  const [questions, setQuestions] = useState(null);

  function load() {
    api
      .get("/questions/bookmarks")
      .then((res) => setQuestions(res.data))
      .catch((err) => showToast(err.response?.data?.message || "Failed to load bookmarks", "error"));
  }

  useEffect(load, []);

  async function removeBookmark(id) {
    try {
      await api.post(`/questions/${id}/bookmark`);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to remove bookmark", "error");
    }
  }

  if (!questions) return <SkeletonPage />;

  return (
    <div className="page">
      <p className="page-eyebrow">Revision</p>
      <div className="page-heading-row">
        <h1>Bookmarked Questions</h1>
      </div>
      {questions.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">
            <Icon name="star" size={26} />
          </div>
          <p>No bookmarks yet. Bookmark questions from the Question Bank.</p>
        </div>
      ) : (
        <ul className="question-list">
          {questions.map((q) => (
            <li key={q._id} className="glass-panel question-item">
              <div className="question-header">
                <span className="badge">{q.domain}</span>
                <span className={`badge badge-${q.difficulty}`}>{q.difficulty}</span>
                <span className="question-title">{q.title}</span>
                <button className="bookmark-btn active" onClick={() => removeBookmark(q._id)}>
                  ★ Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
