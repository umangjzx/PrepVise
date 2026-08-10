import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import Icon from "./Icon";

export default function TagInput({ value, onChange, placeholder = "Add a company..." }) {
  const [known, setKnown] = useState([]);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api
      .get("/questions/companies")
      .then((res) => setKnown(res.data.map((c) => c.company)))
      .catch(() => setKnown([]));
  }, []);

  const suggestions = useMemo(() => {
    if (!text.trim()) return [];
    const q = text.trim().toLowerCase();
    return known.filter((c) => c.toLowerCase().includes(q) && !value.includes(c)).slice(0, 6);
  }, [text, known, value]);

  function commit(tag) {
    const clean = tag.trim();
    if (!clean || value.includes(clean)) return;
    onChange([...value, clean]);
    setText("");
    setOpen(false);
  }

  function removeTag(tag) {
    onChange(value.filter((t) => t !== tag));
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit(text);
    } else if (e.key === "Backspace" && !text && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  }

  return (
    <div className="tag-input">
      <div className="tag-input-chips">
        {value.map((tag) => (
          <span key={tag} className="tag-chip">
            {tag}
            <button type="button" onClick={() => removeTag(tag)} aria-label={`Remove ${tag}`}>
              <Icon name="x" size={11} />
            </button>
          </span>
        ))}
        <input
          value={text}
          placeholder={value.length === 0 ? placeholder : ""}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={handleKeyDown}
        />
      </div>
      {open && suggestions.length > 0 && (
        <div className="tag-suggestions">
          {suggestions.map((s) => (
            <button type="button" key={s} onMouseDown={() => commit(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
