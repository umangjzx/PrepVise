import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: "grid" },
  { label: "Question Bank", path: "/questions", icon: "search" },
  { label: "Mock Interview", path: "/interview", icon: "clock" },
  { label: "Bookmarks", path: "/bookmarks", icon: "star" },
  { label: "Leaderboard", path: "/leaderboard", icon: "trophy" },
  { label: "Profile", path: "/profile", icon: "user" },
];

export default function CommandPalette({ open, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [questions, setQuestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setQuestions([]);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !query.trim()) {
      setQuestions([]);
      return;
    }
    const t = setTimeout(() => {
      api
        .get("/questions", { params: { search: query.trim(), limit: 6 } })
        .then((res) => setQuestions(res.data.items))
        .catch(() => setQuestions([]));
    }, 250);
    return () => clearTimeout(t);
  }, [query, open]);

  const navResults = useMemo(() => {
    const items = user?.role === "admin" ? [...NAV_ITEMS, { label: "Admin Panel", path: "/admin", icon: "wrench" }] : NAV_ITEMS;
    if (!query.trim()) return items;
    return items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()));
  }, [query, user]);

  const questionResults = useMemo(() => {
    if (!query.trim()) return [];
    return questions.slice(0, 6);
  }, [query, questions]);

  const combined = [
    ...navResults.map((r) => ({ type: "nav", ...r })),
    ...questionResults.map((r) => ({ type: "question", label: r.title, path: "/questions", icon: "search" })),
  ];

  function go(path) {
    navigate(path);
    onClose();
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, combined.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      const item = combined[activeIndex];
      if (item) go(item.path);
    }
  }

  if (!open) return null;

  return (
    <div className="modal-backdrop command-backdrop" onClick={onClose}>
      <div className="command-palette" onClick={(e) => e.stopPropagation()}>
        <div className="command-input-row">
          <Icon name="search" size={17} />
          <input
            ref={inputRef}
            placeholder="Search pages or questions..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <span className="command-esc">ESC</span>
        </div>
        <div className="command-results">
          {combined.length === 0 && <p className="command-empty">No results.</p>}
          {combined.map((item, idx) => (
            <button
              key={`${item.type}-${item.label}-${idx}`}
              className={idx === activeIndex ? "command-item active" : "command-item"}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => go(item.path)}
            >
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
              {item.type === "question" && <span className="command-tag">question</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
