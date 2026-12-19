// lib/breakEven.js — month in which on-premise (upfront + upkeep) becomes cheaper than the cheapest cloud option.
import { CONFIG } from "../config.js";

export function breakEven(result) {
  const onPrem = result.options.find((o) => o.option === "On-premise");
  const cloud = result.options
    .filter((o) => o.option !== "On-premise")
    .reduce((a, b) => (b.total < a.total ? b : a));

  const upfront = onPrem.servers * CONFIG.rates.onPrem.oneTime;
  const upkeep = onPrem.servers * CONFIG.rates.onPrem.monthlyUpkeep;
  const horizon = CONFIG.breakEvenHorizonMonths;

  const points = [];
  let month = null;
  for (let m = 0; m <= horizon; m++) {
    const cloudCum = cloud.total * m;
    const onPremCum = upfront + upkeep * m;
    points.push({ month: m, cloud: cloudCum, onPrem: onPremCum });
    if (month === null && m > 0 && onPremCum <= cloudCum) month = m;
  }

  return {
    cloudOption: cloud.option,
    cloudMonthly: cloud.total,
    servers: onPrem.servers,
    upfront,
    upkeep,
    horizon,
    month, // null = never within the horizon
    points,
  };
}