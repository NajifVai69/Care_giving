import { useEffect, useState } from "react";
import { api, setToken } from "../api.js";
import CaregiverCard from "../components/CaregiverCard.jsx";

const BLANK = { name: "", age: "", gender: "Female", type: "", location: "", phone: "", pin: "1234", available: 1 };

const STATUS_LABEL = { pending: "Pending", assigned: "Assigned", done: "Done" };
const STATUS_COLOR = { pending: "off", assigned: "on", done: "done" };

export default function AdminView() {
  const [authed, setAuthed]     = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError]       = useState(null);

  const [caregivers, setCaregivers]   = useState([]);
  const [requests, setRequests]       = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [filterOpts, setFilterOpts]   = useState({ locations: [], types: [], genders: [] });

  const [form, setForm]       = useState(BLANK);
  const [editingId, setEditingId] = useState(null);
  const [uploadMsg, setUploadMsg] = useState(null);

  // Caregiver search filter
  const [filters, setFilters]       = useState({ location: "", type: "", available: "1" });
  const [matchedList, setMatchedList] = useState(null); // null = not open

  // Which request the admin is currently trying to assign a caregiver for
  const [activeRequest, setActiveRequest] = useState(null);

  // Tab: "requests" | "assignments" | "caregivers"
  const [tab, setTab] = useState("requests");

  async function login(e) {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.loginAdmin(password);
      setToken(res.token);
      setAuthed(true);
    } catch (err) {
      setError(err.message);
    }
  }

  function refresh() {
    api.caregivers({}).then(setCaregivers).catch(() => {});
    api.listRequests().then(setRequests).catch(() => {});
    api.listAssignments().then(setAssignments).catch(() => {});
    api.filters().then(setFilterOpts).catch(() => {});
  }
  useEffect(() => { if (authed) refresh(); }, [authed]);

  // ---------- request actions ----------

  async function assignCaregiver(request, caregiver) {
    await api.updateRequest(request.id, {
      status: "assigned",
      assigned_caregiver_id: caregiver.id,
      assigned_caregiver_name: caregiver.name,
    });
    setActiveRequest(null);
    setMatchedList(null);
    setTab("requests");
    refresh();
  }

  async function markDone(requestId) {
    await api.updateRequest(requestId, { status: "done" });
    refresh();
  }

  async function unassign(requestId) {
    await api.updateRequest(requestId, {
      status: "pending",
      assigned_caregiver_id: null,
      assigned_caregiver_name: null,
    });
    refresh();
  }

  // ---------- find-match flow ----------

  async function findMatch(request) {
    const f = { location: request.location || "", type: request.type || "", available: "1" };
    setActiveRequest(request);
    setFilters(f);
    setTab("caregivers");
    window.scrollTo({ top: 0, behavior: "smooth" });
    // auto-run search immediately so the Assign buttons appear without an extra click
    const active = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ""));
    const res = await api.caregivers(active).catch(() => []);
    setMatchedList(res);
  }

  async function runFilter() {
    const active = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ""));
    const res = await api.caregivers(active).catch(() => []);
    setMatchedList(res);
  }

  function clearSearch() {
    setFilters({ location: "", type: "", available: "1" });
    setMatchedList(null);
    setActiveRequest(null);
  }

  // ---------- caregiver CRUD ----------

  async function save(e) {
    e.preventDefault();
    const payload = { ...form, available: Number(form.available) };
    if (editingId) await api.updateCaregiver(editingId, payload);
    else await api.createCaregiver(payload);
    setForm(BLANK); setEditingId(null);
    refresh();
  }

  function edit(c) {
    setEditingId(c.id);
    setForm({ ...c, age: c.age || "", available: c.available });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id) {
    if (confirm("Delete this caregiver?")) { await api.deleteCaregiver(id); refresh(); }
  }

  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const replace = confirm("OK = REPLACE all caregivers.\nCancel = ADD to existing list.");
    try {
      const res = await api.upload(file, replace);
      setUploadMsg(`Imported ${res.imported} caregiver(s).`);
      refresh();
    } catch (err) {
      setUploadMsg("Upload failed: " + err.message);
    }
    e.target.value = "";
  }

  const set  = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setF = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  const pendingCount  = requests.filter((r) => r.status === "pending" || !r.status).length;
  const assignedCount = assignments.length;

  // ---------- login screen ----------

  if (!authed) {
    return (
      <form className="card" onSubmit={login}>
        <h2>Admin login</h2>
        <label>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="admin123" />
        {error && <p className="error">{error}</p>}
        <div className="spacer" />
        <button className="btn" type="submit">Log in</button>
        <p className="muted" style={{ marginTop: 10 }}>Demo password: admin123</p>
      </form>
    );
  }

  // ---------- main admin UI ----------

  return (
    <div>
      {/* Tab bar */}
      <div className="tab-bar">
        <button className={"tab-btn" + (tab === "requests" ? " active" : "")} onClick={() => setTab("requests")}>
          Requests {pendingCount > 0 && <span className="badge-count">{pendingCount}</span>}
        </button>
        <button className={"tab-btn" + (tab === "assignments" ? " active" : "")} onClick={() => setTab("assignments")}>
          Assignments {assignedCount > 0 && <span className="badge-count">{assignedCount}</span>}
        </button>
        <button className={"tab-btn" + (tab === "caregivers" ? " active" : "")} onClick={() => setTab("caregivers")}>
          Caregivers ({caregivers.length})
        </button>
      </div>

      {/* ═══════════ REQUESTS TAB ═══════════ */}
      {tab === "requests" && (
        <div>
          <h2>All requests ({requests.length})</h2>
          {requests.length === 0 && <p className="muted">No requests yet.</p>}
          {requests.map((r) => {
            const status = r.status || "pending";
            return (
              <div className="card" key={r.id}>
                <div className="cg-head">
                  <div>
                    <div className="cg-name">{r.client_name}</div>
                    <div className="cg-meta">
                      {r.client_phone && <span>{r.client_phone} · </span>}
                      {new Date(r.created_at).toLocaleString()}
                    </div>
                  </div>
                  <span className={"badge " + STATUS_COLOR[status]}>
                    {STATUS_LABEL[status]}
                  </span>
                </div>

                <div className="cg-meta" style={{ marginTop: 6 }}>
                  {[r.type, r.location].filter(Boolean).join(" · ")}
                </div>
                {r.notes && <p style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{r.notes}</p>}

                {/* Assigned caregiver info */}
                {r.assigned_caregiver_name && (
                  <div className="assigned-box">
                    <span>Caregiver: <strong>{r.assigned_caregiver_name}</strong></span>
                  </div>
                )}

                <div className="spacer" />
                <div className="row">
                  {status !== "done" && (
                    <button className="btn small" onClick={() => findMatch(r)}>
                      {status === "assigned" ? "Re-assign →" : "Find match →"}
                    </button>
                  )}
                  {status === "assigned" && (
                    <button className="btn small" style={{ background: "var(--green)" }} onClick={() => markDone(r.id)}>
                      Mark as Done ✓
                    </button>
                  )}
                  {status === "assigned" && (
                    <button className="btn secondary small" onClick={() => unassign(r.id)}>Unassign</button>
                  )}
                  {status === "done" && (
                    <span className="muted" style={{ fontSize: 13 }}>Request completed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══════════ ASSIGNMENTS TAB ═══════════ */}
      {tab === "assignments" && (
        <div>
          <h2>Active assignments ({assignedCount})</h2>
          {assignments.length === 0 && (
            <p className="muted">No active assignments. Assign a caregiver from the Requests tab.</p>
          )}
          {assignments.map((a) => (
            <div className="card" key={a.caregiver_id}>
              <div className="cg-head">
                <div>
                  <div className="cg-name">{a.caregiver_name}</div>
                  <div className="cg-meta">Caregiver</div>
                </div>
                <span className="badge on">{a.clients.length} client{a.clients.length !== 1 ? "s" : ""}</span>
              </div>
              <div style={{ marginTop: 12 }}>
                {a.clients.map((c) => (
                  <div className="client-row" key={c.request_id}>
                    <div>
                      <span className="cg-name" style={{ fontSize: 15 }}>{c.client_name}</span>
                      {c.client_phone && <span className="cg-meta"> · {c.client_phone}</span>}
                      <div className="cg-meta">{[c.type, c.location].filter(Boolean).join(" · ")}</div>
                    </div>
                    <div className="row" style={{ gap: 6, marginTop: 6 }}>
                      <button
                        className="btn small"
                        style={{ background: "var(--green)" }}
                        onClick={() => markDone(c.request_id)}
                      >
                        Mark Done ✓
                      </button>
                      <button className="btn secondary small" onClick={() => unassign(c.request_id)}>
                        Unassign
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ═══════════ CAREGIVERS TAB ═══════════ */}
      {tab === "caregivers" && (
        <div>
          {/* Active-request banner */}
          {activeRequest && (
            <div className="active-request-banner">
              <div>
                <strong>Finding match for:</strong> {activeRequest.client_name}
                {activeRequest.type && <> · {activeRequest.type}</>}
                {activeRequest.location && <> in {activeRequest.location}</>}
              </div>
              <button className="btn secondary small" onClick={clearSearch}>Cancel</button>
            </div>
          )}

          {/* Filter panel */}
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Search caregivers</h2>
            <div className="filters">
              <div>
                <label>Location</label>
                <select value={filters.location} onChange={setF("location")}>
                  <option value="">All areas</option>
                  {filterOpts.locations.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label>Care type</label>
                <select value={filters.type} onChange={setF("type")}>
                  <option value="">All types</option>
                  {filterOpts.types.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label>Availability</label>
                <select value={filters.available} onChange={setF("available")}>
                  <option value="1">Available now</option>
                  <option value="">All</option>
                  <option value="0">Busy</option>
                </select>
              </div>
            </div>
            <div className="spacer" />
            <button className="btn" onClick={runFilter}>Search</button>
          </div>

          {/* Search results */}
          {matchedList !== null && (
            <div>
              <p className="muted">{matchedList.length} caregiver(s) found</p>
              {matchedList.length === 0 && <p className="muted">No caregivers match these filters.</p>}
              {matchedList.map((c) => (
                <CaregiverCard key={c.id} c={c}>
                  <div className="spacer" />
                  <div className="row">
                    {activeRequest && (
                      <button
                        className="btn small"
                        onClick={() => assignCaregiver(activeRequest, c)}
                      >
                        Assign to {activeRequest.client_name.split(" ")[0]}
                      </button>
                    )}
                    <button className="btn secondary small" onClick={() => edit(c)}>Edit</button>
                    <button className="btn danger small" onClick={() => remove(c.id)}>Delete</button>
                  </div>
                </CaregiverCard>
              ))}
            </div>
          )}

          {/* Add / Edit form */}
          <div className="card" style={{ marginTop: 24 }}>
            <h2 style={{ marginTop: 0 }}>{editingId ? "Edit caregiver" : "Add caregiver"}</h2>
            <form onSubmit={save}>
              <div className="filters">
                <div className="full"><label>Name *</label><input value={form.name} onChange={set("name")} required /></div>
                <div><label>Age</label><input value={form.age} onChange={set("age")} type="number" /></div>
                <div>
                  <label>Gender</label>
                  <select value={form.gender} onChange={set("gender")}>
                    <option>Female</option><option>Male</option>
                  </select>
                </div>
                <div><label>Type</label><input value={form.type} onChange={set("type")} placeholder="Nurse" /></div>
                <div><label>Location</label><input value={form.location} onChange={set("location")} placeholder="Gulshan" /></div>
                <div><label>Phone</label><input value={form.phone} onChange={set("phone")} /></div>
                <div><label>PIN</label><input value={form.pin} onChange={set("pin")} /></div>
                <div>
                  <label>Available</label>
                  <select value={form.available} onChange={set("available")}>
                    <option value={1}>Yes</option><option value={0}>No</option>
                  </select>
                </div>
              </div>
              <div className="spacer" />
              <div className="row">
                <button className="btn" type="submit">{editingId ? "Save changes" : "Add caregiver"}</button>
                {editingId && (
                  <button className="btn secondary" type="button" onClick={() => { setForm(BLANK); setEditingId(null); }}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Upload */}
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Upload from Excel</h2>
            <p className="muted" style={{ marginTop: 0 }}>Columns: name, age, gender, type, location, phone, pin, available</p>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={upload} />
            {uploadMsg && <p className="success">{uploadMsg}</p>}
          </div>

          {/* Full list */}
          <h2>All caregivers ({caregivers.length})</h2>
          {caregivers.map((c) => (
            <div className="card" key={c.id}>
              <div className="cg-head">
                <div>
                  <div className="cg-name">{c.name}</div>
                  <div className="cg-meta">{c.type} · {c.location} · {c.phone}</div>
                </div>
                <span className={"badge " + (c.available ? "on" : "off")}>{c.available ? "Available" : "Busy"}</span>
              </div>
              <div className="spacer" />
              <div className="row">
                <button className="btn secondary small" onClick={() => edit(c)}>Edit</button>
                <button className="btn danger small" onClick={() => remove(c.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
