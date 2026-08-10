import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="page fade-in" style={{ textAlign: "center", paddingTop: "4rem" }}>
      <p className="page-eyebrow">404</p>
      <h1>This page wandered off.</h1>
      <p className="page-sub" style={{ margin: "0.75rem 0 1.5rem" }}>
        The page you're looking for doesn't exist or was moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Back to safety
      </Link>
    </div>
  );
}
