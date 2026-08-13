import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      showToast("Welcome back!", "success");
      navigate(loggedInUser.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page fade-in">
      <div className="auth-hero">
        <h1>
          Every question. <br />
          <span className="gradient-text">Every attempt. Tracked.</span>
        </h1>
        <p>Sign in to pick up your prep where you left off — streaks, scores, and bookmarks included.</p>
        <div className="auth-hero-stats">
          <div>
            <strong>4</strong>
            <span>Question domains</span>
          </div>
          <div>
            <strong>∞</strong>
            <span>Mock sessions</span>
          </div>
          <div>
            <strong>100%</strong>
            <span>Free to practice</span>
          </div>
        </div>
      </div>
      <div className="auth-panel-wrap">
        <form className="auth-form auth-card glass-panel" onSubmit={handleSubmit}>
          <h2>Log in to PrepWise</h2>
          {error && <p className="form-error">{error}</p>}
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Logging in..." : "Log In"}
          </button>
          <p className="auth-card-footer">
            No account? <Link to="/register">Register</Link>
          </p>
          <p className="demo-hint">Demo: candidate@prepwise.com / Candidate@123</p>
        </form>
      </div>
    </div>
  );
}
