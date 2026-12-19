// Plain SVG chart. Each bar = instances needed in that hour.
// Blue part = instances actually serving, red part = shortfall caused by the scale-up delay.
// Dashed line = fixed provisioning for the peak.
export default function ElasticityChart({ sim }) {
  const W = 760, H = 300, L = 44, R = 16, T = 16, B = 36;
  const innerW = W - L - R;
  const innerH = H - T - B;
  const max = sim.fixedInstances;
  const slot = innerW / 24;
  const barW = slot * 0.7;
  const y = (v) => T + innerH - (v / max) * innerH;

  const step = Math.max(1, Math.ceil(max / 8));
  const ticks = [];
  for (let v = 0; v <= max; v += step) ticks.push(v);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Instances needed per hour versus fixed provisioning">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3eaf3" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5a6c86">{v}</text>
        </g>
      ))}

      {sim.needed.map((n, h) => {
        const x = L + h * slot + (slot - barW) / 2;
        const s = sim.serving[h];
        return (
          <g key={h}>
            <rect x={x} y={y(s)} width={barW} height={y(0) - y(s)} fill="#1d4e89" />
            {n > s && <rect x={x} y={y(n)} width={barW} height={y(s) - y(n)} fill="#d64545" />}
            {h % 3 === 0 && (
              <text x={x + barW / 2} y={H - 14} textAnchor="middle" fontSize="11" fill="#5a6c86">
                {String(h).padStart(2, "0")}
              </text>
            )}
          </g>
        );
      })}

      <line x1={L} x2={W - R} y1={y(max)} y2={y(max)} stroke="#e08a00" strokeWidth="2" strokeDasharray="6 4" />
      <text x={W - R} y={y(max) - 6} textAnchor="end" fontSize="12" fill="#e08a00">
        Fixed for peak: {max}
      </text>
      <text x={L} y={H - 1} fontSize="11" fill="#5a6c86">Hour of day</text>
    </svg>
  );
}