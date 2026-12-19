"use client";
import { useEffect, useState } from "react";
import { inr } from "../../lib/format.js";

const peak = (t) => Math.max(...t);
const avg = (t) => Math.round((t.reduce((a, b) => a + b, 0) / t.length) * 10) / 10;

export default function Compare() {
  const [list, setList] = useState([]);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [da, setDa] = useState(null);
  const [db, setDb] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/scenarios")
      .then((r) => r.json())
      .then((d) => (Array.isArray(d) ? setList(d) : setError(d.error || "Could not load scenarios")))
      .catch(() => setError("Could not load scenarios"));
  }, []);

  async function load(id, setter) {
    if (!id) return setter(null);
    const res = await fetch(`/api/scenarios/${id}`);
    const data = await res.json();
    if (res.ok) setter(data);
    else setError(data.error);
  }

  const rows = [];
  if (da && db) {
    rows.push(["Users", da.workload.users, db.workload.users]);
    rows.push(["Peak traffic (req/s)", peak(da.workload.traffic), peak(db.workload.traffic)]);
    rows.push(["Average traffic (req/s)", avg(da.workload.traffic), avg(db.workload.traffic)]);
    rows.push(["Storage (GB)", da.workload.storageGb, db.workload.storageGb]);
    rows.push(["Data out (GB)", da.workload.dataOutGb, db.workload.dataOutGb]);
    rows.push(["OS control needed", da.workload.needsOsControl ? "Yes" : "No", db.workload.needsOsControl ? "Yes" : "No"]);
    rows.push(["Data on campus", da.workload.dataOnCampus ? "Yes" : "No", db.workload.dataOnCampus ? "Yes" : "No"]);
    rows.push(["Service model", da.recommendation.serviceModel, db.recommendation.serviceModel]);
    rows.push(["Deployment model", da.recommendation.deploymentModel, db.recommendation.deploymentModel]);
    da.options.forEach((o, i) => rows.push([`${o.option} (monthly)`, inr(o.total), inr(db.options[i].total)]));
    rows.push(["Cheapest option", da.cheapest, db.cheapest]);
    rows.push(["Elasticity waste", da.simulation.wastePercent + "%", db.simulation.wastePercent + "%"]);
    rows.push(["Saved by scaling (monthly)", inr(da.simulation.saved), inr(db.simulation.saved)]);
    rows.push(["SLA breach hours per day", da.simulation.breachHours.length, db.simulation.breachHours.length]);
  }

  return (
    <div className="card">
      <h1>Compare two scenarios</h1>
      <div className="row">
        <div>
          <label>Scenario A</label>
          <select value={a} onChange={(e) => { setA(e.target.value); load(e.target.value, setDa); }}>
            <option value="">Select...</option>
            {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label>Scenario B</label>
          <select value={b} onChange={(e) => { setB(e.target.value); load(e.target.value, setDb); }}>
            <option value="">Select...</option>
            {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {list.length < 2 && !error && <p className="hint">Save at least two scenarios on the Advisor page to compare them.</p>}

      {rows.length > 0 && (
        <table style={{ marginTop: 20 }}>
          <thead>
            <tr><th></th><th>{da.name}</th><th>{db.name}</th></tr>
          </thead>
          <tbody>
            {rows.map(([label, x, y]) => (
              <tr key={label}><td>{label}</td><td>{x}</td><td>{y}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}