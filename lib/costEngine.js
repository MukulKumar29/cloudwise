// lib/costEngine.js — all cost calculations. Numbers come from config.js only.
import { CONFIG } from "../config.js";

const { targetUtilisation, minInstances } = CONFIG.scaling;
const R = CONFIG.rates;
const DAYS = CONFIG.hoursInMonth / 24; // 30 days

const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const round2 = (n) => Math.round(n * 100) / 100;

// Instances needed in one hour = ceiling(rps / (capacity x target utilisation)), never below minimum.
// toFixed guards against floating-point noise (e.g. 105.00000000000001)
export function instancesNeeded(rps, capacity) {
  const ratio = Number((rps / (capacity * targetUtilisation)).toFixed(9));
  return Math.max(minInstances, Math.ceil(ratio));
}

export function instancesPerHour(traffic, capacity) {
  return traffic.map((rps) => instancesNeeded(rps, capacity));
}

// ---------- validation ----------
export function validateWorkload(body) {
  const errors = [];
  const num = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;

  if (!body || typeof body !== "object") {
    return { ok: false, errors: ["Body must be a JSON object"] };
  }
  if (!num(body.users)) errors.push("users must be a number >= 0");
  if (!num(body.storageGb)) errors.push("storageGb must be a number >= 0");
  if (!num(body.dataOutGb)) errors.push("dataOutGb must be a number >= 0");
  if (!Array.isArray(body.traffic) || body.traffic.length !== 24 || !body.traffic.every(num)) {
    errors.push("traffic must be an array of exactly 24 numbers >= 0 (requests per second for each hour)");
  }
  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    workload: {
      users: body.users,
      traffic: body.traffic,
      storageGb: body.storageGb,
      dataOutGb: body.dataOutGb,
      needsOsControl: Boolean(body.needsOsControl),
      dataOnCampus: Boolean(body.dataOnCampus),
    },
  };
}

// ---------- one result row ----------
function row(option, compute, storage, transfer, extra = {}) {
  return {
    option,
    compute: round2(compute),
    storage: round2(storage),
    transfer: round2(transfer),
    total: round2(compute + storage + transfer),
    ...extra,
  };
}

// ---------- main function ----------
export function estimate(w) {
  const storage = w.storageGb * R.storagePerGbMonth;
  const transfer = w.dataOutGb * R.transferPerGb;
  const sizes = Object.entries(R.iaas); // small, medium, large

  // 1. On-demand IaaS: pay for instances used each hour, for every day of the month. Cheapest size wins.
  let onDemand = null;
  for (const [key, vm] of sizes) {
    const perHour = instancesPerHour(w.traffic, vm.capacity);
    const instanceHours = sum(perHour) * DAYS;
    const r = row("On-demand IaaS", instanceHours * vm.pricePerHour, storage, transfer, {
      vmSize: key,
      instanceHours,
    });
    if (!onDemand || r.total < onDemand.total) onDemand = r;
  }

  // 2. Reserved IaaS: fixed instances for the peak, charged all 720 hours, 40% off.
  let reserved = null;
  for (const [key, vm] of sizes) {
    const peak = Math.max(...instancesPerHour(w.traffic, vm.capacity));
    const compute = peak * vm.pricePerHour * CONFIG.hoursInMonth * (1 - R.reservedDiscount);
    const r = row("Reserved IaaS", compute, storage, transfer, {
      vmSize: key,
      reservedInstances: peak,
    });
    if (!reserved || r.total < reserved.total) reserved = r;
  }

  // 3. PaaS: same formula, PaaS capacity and price.
  const paasHours = sum(instancesPerHour(w.traffic, R.paas.capacity)) * DAYS;
  const paas = row("PaaS", paasHours * R.paas.pricePerHour, storage, transfer, {
    instanceHours: paasHours,
  });

  // 4. SaaS: per user per month. Storage and transfer are included in the subscription.
  const saas = row("SaaS", w.users * R.saasPerUserPerMonth, 0, 0, {
    note: "Storage and transfer included in subscription",
  });

  // 5. On-premise: own servers, fixed cost. One-time cost spread over 36 months + monthly upkeep.
  const peakRps = Math.max(...w.traffic);
  const servers = instancesNeeded(peakRps, R.onPrem.capacity);
  const perServerMonthly = R.onPrem.oneTime / R.onPrem.amortiseMonths + R.onPrem.monthlyUpkeep;
  const onPrem = row("On-premise", servers * perServerMonthly, 0, 0, {
    servers,
    note: "Own hardware: no per-GB storage or transfer charges",
  });

  const options = [onDemand, reserved, paas, saas, onPrem];
  const cheapest = options.reduce((a, b) => (b.total < a.total ? b : a));

  return { workload: w, options, cheapest: cheapest.option };
}