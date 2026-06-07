import React from "react";

export default function CaregiverCard({ c, children }) {
  return (
    <div className="card">
      <div className="cg-head">
        <div>
          <div className="cg-name">{c.name}</div>
          <div className="cg-meta">
            {[c.gender, c.age ? `${c.age} yrs` : null].filter(Boolean).join(" · ")}
          </div>
        </div>
        <span className={"badge " + (c.available ? "on" : "off")}>
          {c.available ? "Available" : "Busy"}
        </span>
      </div>
      <div>
        {c.type && <span className="tag">{c.type}</span>}
        {c.location && <span className="tag">📍 {c.location}</span>}
        {c.phone && <span className="tag">📞 {c.phone}</span>}
      </div>
      {children}
    </div>
  );
}
