import { useEffect, useState } from "react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { SkeletonPage } from "../components/Skeleton";
import Icon from "../components/Icon";

export default function Leaderboard() {
  const { showToast } = useToast();
  const [rows, setRows] = useState(null);

  useEffect(() => {
    api
      .get("/dashboard/leaderboard")
      .then((res) => setRows(res.data))
      .catch((err) => showToast(err.response?.data?.message || "Failed to load leaderboard", "error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!rows) return <SkeletonPage />;

  return (
    <div className="page">
      <p className="page-eyebrow">Rankings</p>
      <div className="page-heading-row">
        <h1>Leaderboard</h1>
        <span className="page-sub">Top candidates by average score</span>
      </div>

      {rows.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">
            <Icon name="trophy" size={30} />
          </div>
          <p>No completed attempts yet. Be the first on the board!</p>
        </div>
      ) : (
        <ul className="leaderboard-list">
          {rows.map((r) => (
            <li
              key={r.userId}
              className={r.isCurrentUser ? "glass-panel leaderboard-row current-user" : "glass-panel leaderboard-row"}
            >
              <span className={r.rank <= 3 ? `leaderboard-rank medal medal-${r.rank}` : "leaderboard-rank"}>
                {r.rank <= 3 ? <Icon name="award" size={16} /> : `#${r.rank}`}
              </span>
              <span className="leaderboard-name">
                {r.name}
                {r.isCurrentUser && <span className="badge" style={{ marginLeft: 8 }}>You</span>}
              </span>
              <span className="leaderboard-attempts">{r.totalAttempts} attempts</span>
              <span className="leaderboard-score">{r.averageScore}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
