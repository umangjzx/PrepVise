import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Icon from "./Icon";

const LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/questions", label: "Question Bank" },
  { to: "/interview", label: "Mock Interview" },
  { to: "/review", label: "Review" },
  { to: "/companies", label: "Companies" },
  { to: "/decks", label: "Decks" },
  { to: "/bookmarks", label: "Bookmarks" },
  { to: "/leaderboard", label: "Leaderboard" },
];

export default function Navbar({ onOpenPalette }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login");
    setMobileOpen(false);
  }

  function linkClass({ isActive }) {
    return isActive ? "nav-link active" : "nav-link";
  }

  const initials = user?.name
    ?.split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const links = user?.role === "admin" ? [...LINKS, { to: "/admin", label: "Admin" }] : LINKS;

  return (
    <nav className="navbar">
      <NavLink to={user ? "/dashboard" : "/"} className="navbar-brand">
        <span className="brand-mark">
          <Icon name="sparkles" size={16} />
        </span>
        PrepWise
      </NavLink>

      {user && (
        <>
          <button className="mobile-menu-btn" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle menu">
            <Icon name={mobileOpen ? "x" : "menu"} size={20} />
          </button>

          <div className="navbar-links desktop-only">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
            {user.dailyStreak > 0 && (
              <span className="streak-badge" title={`${user.dailyStreak}-day streak`}>
                <Icon name="flame" size={14} /> {user.dailyStreak}
              </span>
            )}
            <button
              className="btn btn-ghost btn-sm icon-btn"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={15} />
            </button>
            <button className="btn btn-ghost btn-sm command-trigger" onClick={onOpenPalette}>
              <Icon name="command" size={14} /> K
            </button>
            <NavLink to="/profile" className="navbar-user">
              <span className="user-avatar">{initials}</span>
              <span className="navbar-username">{user.name}</span>
            </NavLink>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <Icon name="logout" size={14} />
            </button>
          </div>

          {mobileOpen && (
            <div className="mobile-menu glass-panel">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} className={linkClass} onClick={() => setMobileOpen(false)}>
                  {l.label}
                </NavLink>
              ))}
              <NavLink to="/profile" className={linkClass} onClick={() => setMobileOpen(false)}>
                Profile
              </NavLink>
              <button className="btn btn-ghost btn-sm btn-block" onClick={toggleTheme}>
                <Icon name={theme === "dark" ? "sun" : "moon"} size={14} />{" "}
                {theme === "dark" ? "Light theme" : "Dark theme"}
              </button>
              <button className="btn btn-danger btn-sm btn-block" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </>
      )}
    </nav>
  );
}
