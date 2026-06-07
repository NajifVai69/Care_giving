import React, { useState } from "react";
import ClientView from "./pages/ClientView.jsx";
import AdminView from "./pages/AdminView.jsx";
import CaregiverView from "./pages/CaregiverView.jsx";

export default function App() {
  const [tab, setTab] = useState("client");

  return (
    <div className="app">
      <header className="top">
        <h1>CareConnect</h1>
        <p>Find &amp; manage caregivers — Dhaka</p>
      </header>

      <nav className="tabs">
        <button className={tab === "client" ? "active" : ""} onClick={() => setTab("client")}>
          Find Care
        </button>
        <button className={tab === "caregiver" ? "active" : ""} onClick={() => setTab("caregiver")}>
          Caregiver
        </button>
        <button className={tab === "admin" ? "active" : ""} onClick={() => setTab("admin")}>
          Admin
        </button>
      </nav>

      {tab === "client" && <ClientView />}
      {tab === "caregiver" && <CaregiverView />}
      {tab === "admin" && <AdminView />}
    </div>
  );
}
