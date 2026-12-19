import { RULES } from "../../lib/recommend.js";
import { CONFIG } from "../../config.js";

export const metadata = { title: "How we decide | CloudWise" };

export default function HowWeDecide() {
  const groups = [...new Set(RULES.map((r) => r.group))];
  return (
    <>
      <div className="card">
        <h1>How we decide</h1>
        <p>
          The recommendation is rule-based. Rules are checked top to bottom inside each group, and the first one that
          matches your inputs wins. Prices come from the ABES Cloud rate card in <code>config.js</code>.
        </p>
      </div>

      {groups.map((g) => (
        <div className="card" key={g}>
          <h2>{g}</h2>
          {RULES.filter((r) => r.group === g).map((r) => (
            <div key={r.title}>
              <strong>{r.title}</strong>
              <p>{r.text}</p>
            </div>
          ))}
        </div>
      ))}

      <div className="card">
        <h2>Scaling formula</h2>
        <p>
          Instances needed in an hour = ceiling(requests per second ÷ (instance capacity × {CONFIG.scaling.targetUtilisation * 100}%)),
          never below {CONFIG.scaling.minInstances}.
        </p>
      </div>
    </>
  );
}