import { validateWorkload } from "../../../lib/costEngine.js";
import { analyze } from "../../../lib/analyze.js";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }
  const { ok, errors, workload } = validateWorkload(body);
  if (!ok) return Response.json({ error: "Invalid workload", details: errors }, { status: 400 });
  return Response.json(analyze(workload));
}