import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { SkeletonPage } from "../components/Skeleton";
import TiltCard from "../components/TiltCard";
import Icon from "../components/Icon";

export default function CompanyPrep() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api
      .get("/questions/companies")
      .then((res) => setCompanies(res.data))
      .catch((err) => showToast(err.response?.data?.message || "Failed to load companies", "error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!companies) return <SkeletonPage />;

  const visible = companies.filter((c) => c.company.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="page">
      <p className="page-eyebrow">Targeted Prep</p>
      <div className="page-heading-row">
        <h1>Company Prep Paths</h1>
        <span className="page-sub">{companies.length} companies</span>
      </div>

      <div className="toolbar">
        <div className="search-input">
          <Icon name="search" size={16} />
          <input
            placeholder="Search companies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="glass-panel empty-state">
          <p>No companies match your search.</p>
        </div>
      ) : (
        <div className="company-grid">
          {visible.map((c) => (
            <TiltCard key={c.company}>
              <div className="glass-panel company-card">
                <div className="stat-icon">
                  <Icon name="briefcase" size={18} />
                </div>
                <p className="company-card-name">{c.company}</p>
                <span className="page-sub">{c.count.toLocaleString()} questions</span>
                <div className="admin-form-actions" style={{ marginTop: "1rem" }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigate(`/questions?companyTag=${encodeURIComponent(c.company)}`)}
                  >
                    Browse
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate(`/interview?companyTag=${encodeURIComponent(c.company)}`)}
                  >
                    Start Interview
                  </button>
                </div>
              </div>
            </TiltCard>
          ))}
        </div>
      )}
    </div>
  );
}
