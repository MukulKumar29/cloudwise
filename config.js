// config.js — every number in the app lives here
export const CONFIG = {
  student: {
    rollNo: "2500320100739",
    problem: 2,
  },

  // System parameters (page 1 of the PDF)
  scaling: {
    targetUtilisation: 0.7, // 70% per instance
    minInstances: 1,        // at every hour
    scaleUpDelayHours: 1,   // new instance serves traffic from the next hour
  },

  hoursInMonth: 720,
    breakEvenHorizonMonths: 120, // chart covers 10 years // 30-day month
    // Recommendation rule thresholds
  rules: {
    spikyPeakToAvg: 2, // traffic is "spiky" if peak >= 2 x average
  },

  // ABES Cloud rate card (fictional)
  rates: {
    iaas: {
      small:  { label: "Small (2 vCPU, 4 GB)",  pricePerHour: 4,  capacity: 100 },
      medium: { label: "Medium (4 vCPU, 8 GB)", pricePerHour: 8,  capacity: 200 },
      large:  { label: "Large (8 vCPU, 16 GB)", pricePerHour: 16, capacity: 400 },
    },
    reservedDiscount: 0.4, // 40% off, charged for all 720 hours
    paas: { pricePerHour: 6, capacity: 150 },
    saasPerUserPerMonth: 150,
    onPrem: {
      oneTime: 240000,
      amortiseMonths: 36,
      monthlyUpkeep: 3000,
      capacity: 400, // same as VM Large
    },
    storagePerGbMonth: 2,
    transferPerGb: 5,
  },
};