import Link from "next/link";
import { getSql } from "../../lib/db.js";

export const dynamic = "force-dynamic";

export default async function ScenarioList() {
  const sql = getSql();
  const rows = await sql`SELECT id, name, created_at FROM scenarios ORDER BY created_at DESC LIMIT 50`;
  return (
    <div className="card">
      <h1>Saved scenarios</h1>
      {rows.length === 0 ? (
        <p>No scenarios saved yet. Create one on the <Link href="/">Advisor</Link> page.</p>
      ) : (
        <table>
          <thead><tr><th>Name</th><th>Saved</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/scenario/${r.id}`}>{r.name}</Link></td>
                <td>{new Date(r.created_at).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p><Link href="/compare">Compare two scenarios →</Link></p>
    </div>
  );
}