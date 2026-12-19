import { CONFIG } from "../../config.js";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    roll_no: CONFIG.student.rollNo,
    problem: CONFIG.student.problem,
    commit: (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7),
  });
}