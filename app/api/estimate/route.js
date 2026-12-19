import { estimate, validateWorkload } from "../../../lib/costEngine.js";
import { recommend } from "../../../lib/recommend.js";
import { simulate } from "../../../lib/elasticity.js";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const { ok, errors, workload } = validateWorkload(body);
  if (!ok) {
    return Response.json({ error: "Invalid workload", details: errors }, { status: 400 });
  }

  const result = estimate(workload);
  const onDemand = result.options.find((o) => o.option === "On-demand IaaS");

  return Response.json({
    ...result,
    recommendation: recommend(workload, result),
    simulation: simulate(workload.traffic, onDemand.vmSize),
  });
}