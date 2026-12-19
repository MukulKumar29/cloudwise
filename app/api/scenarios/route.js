import { randomBytes } from "crypto";
import { getSql } from "../../../lib/db.js";
import { validateWorkload } from "../../../lib/costEngine.js";

export const dynamic = "force-dynamic";

// Save a scenario
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }
  const { ok, errors, workload } = validateWorkload(body);
  if (!ok) return Response.json({ error: "Invalid workload", details: errors }, { status: 400 });

  const name = String(body.name || "").trim().slice(0, 80) || "Untitled scenario";
  const id = randomBytes(4).toString("hex"); // 8 characters, e.g. a3f9c01b

  try {
    const sql = getSql();
    await sql`INSERT INTO scenarios (id, name, workload) VALUES (${id}, ${name}, ${JSON.stringify(workload)}::jsonb)`;
  } catch {
    return Response.json({ error: "Could not save the scenario. Database unavailable." }, { status: 500 });
  }
  return Response.json({ id, name, url: `/scenario/${id}` }, { status: 201 });
}

// List recent scenarios
export async function GET() {
  try {
    const sql = getSql();
    const rows = await sql`SELECT id, name, created_at FROM scenarios ORDER BY created_at DESC LIMIT 50`;
    return Response.json(rows);
  } catch {
    return Response.json({ error: "Could not load scenarios. Database unavailable." }, { status: 500 });
  }
}