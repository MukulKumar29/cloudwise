"use client";
import { useState } from "react";
import Link from "next/link";
import { TEMPLATES } from "../lib/templates.js";

const inr = (n) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function Home() {
  const [form, setForm] = useState({
    users: 500,
    template: "college-erp",
    traffic: TEMPLATES["college-erp"].values.join(", "),
    storageGb: 100,
    dataOutGb: 50,
    needsOsControl: false,
    dataOnCampus: false,
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  function pickTemplate(key) {
    setForm((f) => ({
      ...f,
      template: key,
      traffic: key === "custom" ? f.traffic : TEMPLATES[key].values.join(", "),
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    const traffic = form.traffic
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "")
      .map(Number);

    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          users: Number(form.users),
          traffic,
          storageGb: Number(form.storageGb),
          dataOutGb: Number(form.dataOutGb),
          needsOsControl: form.needsOsControl,
          dataOnCampus: form.dataOnCampus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError((data.details || [data.error]).join(". "));
      } else {
        setResult(data);
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="card">
        <h1>Describe your workload</h1>
        <form onSubmit={submit}>
          <div className="row">
            <div>
              <label>Number of users</label>
              <input type="number" min="0" value={form.users} onChange={(e) => set("users", e.target.value)} />
            </div>
            <div>
              <label>Traffic template</label>
              <select value={form.template} onChange={(e) => pickTemplate(e.target.value)}>
                {Object.entries(TEMPLATES).map(([key, t]) => (
                  <option key={key} value={key}>{t.label}</option>
                ))}
                <option value="custom">Custom (type your own)</option>
              </select>
            </div>
          </div>

          <label>24-hour traffic (requests per second, hour 0 to 23, comma separated)</label>
          <textarea
            rows="3"
            value={form.traffic}
            onChange={(e) => setForm((f) => ({ ...f, traffic: e.target.value, template: "custom" }))}
          />

          <div className="row">
            <div>
              <label>Storage (GB)</label>
              <input type="number" min="0" value={form.storageGb} onChange={(e) => set("storageGb", e.target.value)} />
            </div>
            <div>
              <label>Data transfer out (GB per month)</label>
              <input type="number" min="0" value={form.dataOutGb} onChange={(e) => set("dataOutGb", e.target.value)} />
            </div>
          </div>

          <label className="check">
            <input type="checkbox" checked={form.needsOsControl} onChange={(e) => set("needsOsControl", e.target.checked)} />
            I need OS-level control
          </label>
          <label className="check">
            <input type="checkbox" checked={form.dataOnCampus} onChange={(e) => set("dataOnCampus", e.target.checked)} />
            Data must stay on campus
          </label>

          <button type="submit" disabled={loading}>{loading ? "Calculating..." : "Get recommendation"}</button>
        </form>
        {error && <div className="error">{error}</div>}
      </div>

      {result && (
        <>
          <div className="card">
            <h2>Recommendation</h2>
            <div className="badges">
              <span className="badge">Service model: {result.recommendation.serviceModel}</span>
              <span className="badge">Deployment: {result.recommendation.deploymentModel}</span>
            </div>
            <ul>
              {result.recommendation.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <p className="hint">
              Every rule is listed on <Link href="/how-we-decide">How we decide</Link>.
            </p>
          </div>

          <div className="card">
            <h2>Monthly cost (30-day month)</h2>
            <table>
              <thead>
                <tr><th>Option</th><th>Compute</th><th>Storage</th><th>Transfer</th><th>Total</th></tr>
              </thead>
              <tbody>
                {result.options.map((o) => (
                  <tr key={o.option} className={o.option === result.cheapest ? "best" : ""}>
                    <td>{o.option}{o.vmSize ? ` (${o.vmSize})` : ""}</td>
                    <td>{inr(o.compute)}</td>
                    <td>{inr(o.storage)}</td>
                    <td>{inr(o.transfer)}</td>
                    <td>{inr(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="hint">Green row = cheapest option: {result.cheapest}.</p>
          </div>
        </>
      )}
    </>
  );
}