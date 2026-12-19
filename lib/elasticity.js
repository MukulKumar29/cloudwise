// lib/elasticity.js — elasticity simulation. All numbers come from config.js.
import { CONFIG } from "../config.js";
import { instancesPerHour } from "./costEngine.js";

const DAYS = CONFIG.hoursInMonth / 24;
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;

export function simulate(traffic, vmKey) {
  const vm = CONFIG.rates.iaas[vmKey];
  const delay = CONFIG.scaling.scaleUpDelayHours;

  const needed = instancesPerHour(traffic, vm.capacity);

  // Instances actually serving in hour h: scale-down is instant, scale-up takes `delay` hours.
  // So an instance counts only if it was already needed in each of the last `delay` hours.
  const serving = needed.map((_, h) => {
    let s = needed[h];
    for (let k = 1; k <= delay; k++) {
      s = Math.min(s, needed[(((h - k) % 24) + 24) % 24]); // wraps: the day repeats
    }
    return s;
  });

  const breachHours = [];
  needed.forEach((n, h) => {
    if (serving[h] < n) breachHours.push({ hour: h, needed: n, serving: serving[h], shortfall: n - serving[h] });
  });

  const fixedInstances = Math.max(...needed);
  const fixedInstanceHours = fixedInstances * 24;
  const scaledInstanceHours = sum(needed);

  const fixedCost = fixedInstanceHours * DAYS * vm.pricePerHour;
  const scaledCost = scaledInstanceHours * DAYS * vm.pricePerHour;

  return {
    vmKey,
    vmLabel: vm.label,
    capacity: vm.capacity,
    pricePerHour: vm.pricePerHour,
    delayHours: delay,
    needed,
    serving,
    fixedInstances,
    breachHours,
    wastePercent: round1(((fixedInstanceHours - scaledInstanceHours) / fixedInstanceHours) * 100),
    fixedCost: round2(fixedCost),
    scaledCost: round2(scaledCost),
    saved: round2(fixedCost - scaledCost),
  };
}