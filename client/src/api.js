// Single place that talks to the backend.
// Dev: leave VITE_API_URL empty and Vite proxies /api to localhost:4000.
// Prod: set VITE_API_URL to your Render backend URL, e.g. https://care-api.onrender.com
const BASE = import.meta.env.VITE_API_URL || "";

let token = localStorage.getItem("token") || null;

export function setToken(t) {
  token = t;
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}

async function request(path, { method = "GET", body, isForm } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  // public
  caregivers: (params) => request("/api/caregivers?" + new URLSearchParams(params)),
  filters: () => request("/api/filters"),
  submitRequest: (body) => request("/api/requests", { method: "POST", body }),

  // auth
  loginAdmin: (password) => request("/api/auth/admin", { method: "POST", body: { password } }),
  loginCaregiver: (phone, pin) =>
    request("/api/auth/caregiver", { method: "POST", body: { phone, pin } }),

  // admin
  createCaregiver: (body) => request("/api/caregivers", { method: "POST", body }),
  updateCaregiver: (id, body) => request(`/api/caregivers/${id}`, { method: "PUT", body }),
  deleteCaregiver: (id) => request(`/api/caregivers/${id}`, { method: "DELETE" }),
  listRequests: () => request("/api/requests"),
  updateRequest: (id, body) => request(`/api/requests/${id}`, { method: "PATCH", body }),
  listAssignments: () => request("/api/assignments"),
  upload: (file, replace) => {
    const form = new FormData();
    form.append("file", file);
    return request(`/api/upload?replace=${replace ? "true" : "false"}`, {
      method: "POST",
      body: form,
      isForm: true,
    });
  },

  // caregiver / admin
  setAvailability: (id, available) =>
    request(`/api/caregivers/${id}/availability`, { method: "PATCH", body: { available } }),
};
