// Plain SVG line chart: cumulative cost of the cheapest cloud option vs on-premise.
export default function BreakEvenChart({ be }) {
  const W = 760, H = 300, L = 70, R = 16, T = 16, B = 36;
  const innerW = W - L - R;
  const innerH = H - T - B;
  const last = be.points[be.points.length - 1];
  const max = Math.max(last.cloud, last.onPrem);
  const x = (m) => L + (m / be.horizon) * innerW;
  const y = (v) => T + innerH - (v / max) * innerH;
  const line = (key) => be.points.map((p) => `${x(p.month)},${y(p[key])}`).join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const xStep = be.horizon > 60 ? 24 : 12;
  const xTicks = [];
  for (let m = 0; m <= be.horizon; m += xStep) xTicks.push(m);

  const lakh = (v) => (v >= 100000 ? (v / 100000).toFixed(1) + "L" : Math.round(v / 1000) + "k");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Cumulative cost of cloud versus on-premise over time">
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3eaf3" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5a6c86">₹{lakh(v)}</text>
        </g>
      ))}
      {xTicks.map((m) => (
        <text key={m} x={x(m)} y={H - 14} textAnchor="middle" fontSize="11" fill="#5a6c86">{m}</text>
      ))}
      <text x={L} y={H - 1} fontSize="11" fill="#5a6c86">Months</text>

      <polyline points={line("cloud")} fill="none" stroke="#1d4e89" strokeWidth="2.5" />
      <polyline points={line("onPrem")} fill="none" stroke="#e08a00" strokeWidth="2.5" />

      {be.month !== null && (
        <g>
          <line x1={x(be.month)} x2={x(be.month)} y1={T} y2={T + innerH} stroke="#2e9e4f" strokeDasharray="5 4" />
          <circle cx={x(be.month)} cy={y(be.points[be.month].onPrem)} r="5" fill="#2e9e4f" />
          <text x={x(be.month) + 8} y={T + 14} fontSize="12" fill="#2e9e4f">Break-even: month {be.month}</text>
        </g>
      )}
    </svg>
  );
}