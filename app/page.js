"use client";
import { useState } from "react";
import Link from "next/link";
import { TEMPLATES } from "../lib/templates.js";
import ElasticityChart from "./components/ElasticityChart.js";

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
                    <div className="card">
            <h2>Elasticity simulator</h2>
            <p className="hint">
              VM size: {result.simulation.vmLabel}, {result.simulation.capacity} req/s each. Scale-up delay: {result.simulation.delayHours} hour.
            </p>

            <div className="stats">
              <div className="stat"><b>{result.simulation.wastePercent}%</b>over-provisioning waste with fixed peak capacity</div>
              <div className="stat"><b>{inr(result.simulation.saved)}</b>saved per month by scaling</div>
              <div className={result.simulation.breachHours.length ? "stat bad" : "stat"}>
                <b>{result.simulation.breachHours.length}</b>SLA breach hours per day
              </div>
            </div>

            <ElasticityChart sim={result.simulation} />

            <div className="legend">
              <span><i className="dot" style={{ background: "#1d4e89" }} />Instances serving</span>
              <span><i className="dot" style={{ background: "#d64545" }} />Shortfall (scale-up delay)</span>
              <span><i className="dot" style={{ background: "#e08a00" }} />Fixed provisioning for peak</span>
            </div>

            <p className="hint">
              Fixed provisioning costs {inr(result.simulation.fixedCost)} per month; scaling costs {inr(result.simulation.scaledCost)}.
            </p>

            {result.simulation.breachHours.length === 0 ? (
              <p>No SLA breaches: traffic never rises faster than the delay allows.</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Breach hour</th><th>Needed</th><th>Serving</th><th>Shortfall</th></tr>
                </thead>
                <tbody>
                  {result.simulation.breachHours.map((b) => (
                    <tr key={b.hour}>
                      <td>{String(b.hour).padStart(2, "0")}:00</td>
                      <td>{b.needed}</td>
                      <td>{b.serving}</td>
                      <td>{b.shortfall}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}