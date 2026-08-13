import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("prepwise_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 on any authenticated call means the token is missing/expired/invalid.
// Clear it and let AuthContext know so it can drop the user out — without this,
// every page independently shows a generic "failed to load" toast and the user
// is stuck with no way back to the login screen.
const AUTH_ENDPOINTS = ["/auth/login", "/auth/register"];
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthEndpoint = AUTH_ENDPOINTS.some((p) => url.includes(p));
    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem("prepwise_token");
      window.dispatchEvent(new CustomEvent("prepwise:session-expired"));
    }
    return Promise.reject(error);
  }
);

export default api;
