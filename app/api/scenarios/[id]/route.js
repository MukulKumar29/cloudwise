import { getSql } from "../../../../lib/db.js";
import { analyze } from "../../../../lib/analyze.js";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}$/.test(id)) {
    return Response.json({ error: "Invalid scenario id" }, { status: 400 });
  }
  try {
    const sql = getSql();
    const rows = await sql`SELECT id, name, workload, created_at FROM scenarios WHERE id = ${id}`;
    if (rows.length === 0) return Response.json({ error: "Scenario not found" }, { status: 404 });
    const s = rows[0];
    return Response.json({ id: s.id, name: s.name, createdAt: s.created_at, ...analyze(s.workload) });
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 500 });
  }
}