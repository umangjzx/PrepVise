import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(name, email, password);
      showToast("Account created — let's go!", "success");
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page fade-in">
      <div className="auth-hero">
        <h1>
          Interview prep, <br />
          <span className="gradient-text">finally organized.</span>
        </h1>
        <p>
          Create a free account to unlock the question bank, timed mock interviews, and your
          personal analytics dashboard.
        </p>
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
          <h2>Create your account</h2>
          {error && <p className="form-error">{error}</p>}
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Creating account..." : "Register"}
          </button>
          <p className="auth-card-footer">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
