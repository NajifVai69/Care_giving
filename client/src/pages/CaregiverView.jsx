import React, { useState } from "react";
import { api, setToken } from "../api.js";
import CaregiverCard from "../components/CaregiverCard.jsx";

export default function CaregiverView() {
  const [me, setMe] = useState(null);
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function login(e) {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.loginCaregiver(phone, pin);
      setToken(res.token);
      setMe(res.caregiver);
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggle() {
    setSaving(true);
    try {
      const updated = await api.setAvailability(me.id, me.available ? 0 : 1);
      setMe(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    setToken(null);
    setMe(null);
    setPhone(""); setPin("");
  }

  if (!me) {
    return (
      <form className="card" onSubmit={login}>
        <h2>Caregiver login</h2>
        <label>Phone</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01710000001" />
        <div className="spacer" />
        <label>PIN</label>
        <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="1234" />
        {error && <p className="error">{error}</p>}
        <div className="spacer" />
        <button className="btn" type="submit">Log in</button>
        <p className="muted" style={{ marginTop: 10 }}>Demo: 01710000001 / 1234</p>
      </form>
    );
  }

  return (
    <div>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>Hi, {me.name.split(" ")[0]} 👋</h2>
        <button className="btn secondary small" onClick={logout}>Log out</button>
      </div>

      <CaregiverCard c={me} />

      <div className="card">
        <p className="muted" style={{ marginTop: 0 }}>
          Your current status is <b>{me.available ? "Available" : "Busy"}</b>.
          Clients only see you in searches when you are available.
        </p>
        <button
          className={"btn " + (me.available ? "danger" : "")}
          onClick={toggle}
          disabled={saving}
        >
          {saving ? "Saving…" : me.available ? "Set me as Busy" : "Set me as Available"}
        </button>
      </div>
    </div>
  );
}
