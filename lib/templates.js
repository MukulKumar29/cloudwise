// lib/templates.js — ready-made 24-hour traffic curves (requests per second, hour 0 to 23)
export const TEMPLATES = {
  "college-erp": {
    label: "College ERP",
    values: [5, 3, 2, 2, 2, 5, 15, 40, 90, 140, 160, 150, 120, 130, 150, 140, 110, 70, 40, 25, 15, 10, 8, 6],
  },
  "food-delivery": {
    label: "Food delivery",
    values: [10, 5, 3, 2, 2, 5, 10, 25, 40, 50, 80, 160, 220, 150, 70, 50, 60, 90, 180, 260, 300, 220, 120, 40],
  },
  steady: {
    label: "Steady (flat 100 req/s)",
    values: Array(24).fill(100),
  },
};