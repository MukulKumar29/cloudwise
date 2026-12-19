// lib/recommend.js — rule-based recommendation. Thresholds come from config.js.
import { CONFIG } from "../config.js";

// Shown on the "How we decide" page. Rules are checked top to bottom; first match wins.
export const RULES = [
  {
    group: "Service model",
    title: "1. OS-level control needed → IaaS",
    text: "If you must control the operating system (custom software, drivers, OS settings), only IaaS gives you that. PaaS and SaaS hide the OS.",
  },
  {
    group: "Service model",
    title: "2. Data must stay on campus → PaaS",
    text: "A SaaS vendor stores your data on its own servers, so SaaS is ruled out. PaaS lets you run your own app on a platform that can sit on campus.",
  },
  {
    group: "Service model",
    title: "3. SaaS cheaper than PaaS → SaaS",
    text: "If the monthly SaaS subscription costs less than PaaS for your workload, ready-made software wins: no servers and no code to maintain.",
  },
  {
    group: "Service model",
    title: "4. Otherwise → PaaS",
    text: "You don't need the OS, data can leave campus, and SaaS costs more. PaaS lets you focus on your code while the platform runs servers and scaling.",
  },
  {
    group: "Deployment model",
    title: "5. Data on campus AND spiky traffic → Hybrid",
    text: "Keep the data on a private cloud, and burst to a public cloud when traffic peaks. Traffic is spiky when peak >= 2 x average (set in config.js).",
  },
  {
    group: "Deployment model",
    title: "6. Data on campus, steady traffic → Private",
    text: "Everything stays on campus infrastructure. No need for public cloud bursting because traffic is steady.",
  },
  {
    group: "Deployment model",
    title: "7. Data can leave campus → Public",
    text: "Public cloud is pay-as-you-go and elastic, with no hardware to buy.",
  },
];

const inr = (n) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function recommend(w, result) {
  const total = (name) => result.options.find((o) => o.option === name).total;
  const peak = Math.max(...w.traffic);
  const avg = w.traffic.reduce((a, b) => a + b, 0) / w.traffic.length;
  const ratio = avg > 0 ? peak / avg : 0;
  const spiky = ratio >= CONFIG.rules.spikyPeakToAvg;

  let serviceModel, serviceReason;
  if (w.needsOsControl) {
    serviceModel = "IaaS";
    serviceReason = "You need OS-level control, and only IaaS lets you manage the operating system.";
  } else if (w.dataOnCampus) {
    serviceModel = "PaaS";
    serviceReason = "Your data must stay on campus, so SaaS is ruled out. PaaS lets you run your own app without managing servers.";
  } else if (total("SaaS") < total("PaaS")) {
    serviceModel = "SaaS";
    serviceReason = `SaaS costs ${inr(total("SaaS"))} per month for ${w.users} users, less than PaaS at ${inr(total("PaaS"))}. A ready-made service is cheaper and needs no maintenance.`;
  } else {
    serviceModel = "PaaS";
    serviceReason = `You don't need OS control, and PaaS (${inr(total("PaaS"))}) is cheaper than SaaS (${inr(total("SaaS"))}). The platform handles servers and scaling.`;
  }

  let deploymentModel, deploymentReason;
  if (w.dataOnCampus && spiky) {
    deploymentModel = "Hybrid";
    deploymentReason = `Data must stay on campus, but traffic is spiky (peak ${peak} req/s is ${ratio.toFixed(1)}x the average). Keep data private and burst to public cloud at peaks.`;
  } else if (w.dataOnCampus) {
    deploymentModel = "Private";
    deploymentReason = `Data must stay on campus and traffic is steady (peak is ${ratio.toFixed(1)}x the average), so a private cloud is enough.`;
  } else {
    deploymentModel = "Public";
    deploymentReason = "Data can leave campus, so public cloud gives pay-as-you-go pricing and elasticity with no hardware to buy.";
  }

  return { serviceModel, deploymentModel, reasons: [serviceReason, deploymentReason] };
}