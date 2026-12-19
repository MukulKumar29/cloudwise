import { notFound } from "next/navigation";
import { getSql } from "../../../lib/db.js";
import { analyze } from "../../../lib/analyze.js";
import Results from "../../components/Results.js";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({ params }) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}$/.test(id)) notFound();

  const sql = getSql();
  const rows = await sql`SELECT id, name, workload, created_at FROM scenarios WHERE id = ${id}`;
  if (rows.length === 0) notFound();

  const s = rows[0];
  const w = s.workload;
  const result = analyze(w);

  return (
    <>
      <div className="card">
        <h1>{s.name}</h1>
        <p className="hint">
          Scenario {s.id} · saved {new Date(s.created_at).toLocaleString("en-IN")} · {w.users} users · {w.storageGb} GB storage ·{" "}
          {w.dataOutGb} GB data out · OS control: {w.needsOsControl ? "yes" : "no"} · data on campus: {w.dataOnCampus ? "yes" : "no"}
        </p>
        <p className="hint">Share this page's URL with anyone to show them this scenario.</p>
      </div>
      <Results result={result} />
    </>
  );
}