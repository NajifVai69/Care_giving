import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function ClientView() {
  const [opts, setOpts] = useState({ locations: [], types: [] });
  const [form, setForm] = useState({
    client_name: "",
    client_phone: "",
    location: "",
    type: "",
    notes: "",
  });
  const [status, setStatus] = useState(null); // null | "ok" | error string
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.filters().then(setOpts).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      await api.submitRequest(form);
      setStatus("ok");
    } catch (err) {
      setStatus(err.message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setForm({ client_name: "", client_phone: "", location: "", type: "", notes: "" });
    setStatus(null);
  }

  if (status === "ok") {
    return (
      <div className="card" style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
        <h2 style={{ marginTop: 0 }}>Request submitted!</h2>
        <p className="muted">Our team will review your request and contact you shortly.</p>
        <div className="spacer" />
        <button className="btn" onClick={reset}>Submit another request</button>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Request a caregiver</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Tell us what you need and where. Our admin will find the best match and get back to you.
        </p>

        <form onSubmit={submit}>
          <label>Your name *</label>
          <input
            value={form.client_name}
            onChange={set("client_name")}
            placeholder="e.g. Rahim Mia"
            required
          />

          <div className="spacer" />
          <label>Phone number</label>
          <input
            value={form.client_phone}
            onChange={set("client_phone")}
            placeholder="e.g. 017XXXXXXXX"
            type="tel"
          />

          <div className="spacer" />
          <label>Your area / location *</label>
          <select value={form.location} onChange={set("location")} required>
            <option value="">— select area —</option>
            {opts.locations.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>

          <div className="spacer" />
          <label>Type of care needed *</label>
          <select value={form.type} onChange={set("type")} required>
            <option value="">— select service —</option>
            {opts.types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>

          <div className="spacer" />
          <label>Additional notes</label>
          <textarea
            value={form.notes}
            onChange={set("notes")}
            placeholder="e.g. need someone 3 days a week, morning shift, patient is elderly..."
            rows={4}
          />

          {status && status !== "ok" && (
            <p className="error" style={{ marginTop: 8 }}>{status}</p>
          )}

          <div className="spacer" />
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Submitting…" : "Submit request"}
          </button>
        </form>
      </div>
    </div>
  );
}
