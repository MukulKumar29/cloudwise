"use client";
import { useState } from "react";
import Link from "next/link";
import { TEMPLATES } from "../lib/templates.js";
import Results from "./components/Results.js";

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
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(null);
  const [saveError, setSaveError] = useState("");

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  function pickTemplate(key) {
    setForm((f) => ({
      ...f,
      template: key,
      traffic: key === "custom" ? f.traffic : TEMPLATES[key].values.join(", "),
    }));
  }

  function buildPayload() {
    const traffic = form.traffic
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "")
      .map(Number);
    return {
      users: Number(form.users),
      traffic,
      storageGb: Number(form.storageGb),
      dataOutGb: Number(form.dataOutGb),
      needsOsControl: form.needsOsControl,
      dataOnCampus: form.dataOnCampus,
    };
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setSaved(null);
    setSaveError("");
    setLoading(true);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (!res.ok) setError((data.details || [data.error]).join(". "));
      else setResult(data);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    setSaveError("");
    setSaved(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...buildPayload(), name }),
      });
      const data = await res.json();
      if (!res.ok) setSaveError((data.details || [data.error]).join(". "));
      else setSaved(data);
    } catch {
      setSaveError("Could not reach the server. Try again.");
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
          <Results result={result} />

          <div className="card">
            <h2>Save this scenario</h2>
            <label>Scenario name</label>
            <input
              type="text"
              maxLength="80"
              placeholder="e.g. ERP with data on campus"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ width: "100%", padding: 8, border: "1px solid #b8c7da", borderRadius: 6, font: "inherit" }}
            />
            <button type="button" onClick={save}>Save scenario</button>
            {saveError && <div className="error">{saveError}</div>}
            {saved && (
              <div className="ok">
                Saved! Shareable link:{" "}
                <Link href={saved.url}>{saved.url}</Link>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}