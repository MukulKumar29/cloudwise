// lib/analyze.js — one function that runs the whole analysis for a workload.
import { estimate } from "./costEngine.js";
import { recommend } from "./recommend.js";
import { simulate } from "./elasticity.js";
import { breakEven } from "./breakEven.js";

export function analyze(workload) {
  const result = estimate(workload);
  const onDemand = result.options.find((o) => o.option === "On-demand IaaS");
  return {
    ...result,
    recommendation: recommend(workload, result),
    simulation: simulate(workload.traffic, onDemand.vmSize),
    breakEven: breakEven(result),
  };
}