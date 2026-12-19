import Link from "next/link";
import ElasticityChart from "./ElasticityChart.js";
import { inr } from "../../lib/format.js";
import BreakEvenChart from "./BreakEvenChart.js";

export default function Results({ result }) {
  const sim = result.simulation;
  return (
    <>
      <div className="card">
        <h2>Recommendation</h2>
        <div className="badges">
          <span className="badge">Service model: {result.recommendation.serviceModel}</span>
          <span className="badge">Deployment: {result.recommendation.deploymentModel}</span>
        </div>
        <ul>
          {result.recommendation.reasons.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
        <p className="hint">
          Every rule is listed on <Link href="/how-we-decide">How we decide</Link>.
        </p>
      </div>

      <div className="card">
        <h2>Monthly cost (30-day month)</h2>
        <table>
          <thead>
            <tr><th>Option</th><th>Compute</th><th>Storage</th><th>Transfer</th><th>Total</th></tr>
          </thead>
          <tbody>
            {result.options.map((o) => (
              <tr key={o.option} className={o.option === result.cheapest ? "best" : ""}>
                <td>{o.option}{o.vmSize ? ` (${o.vmSize})` : ""}</td>
                <td>{inr(o.compute)}</td>
                <td>{inr(o.storage)}</td>
                <td>{inr(o.transfer)}</td>
                <td>{inr(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">Green row = cheapest option: {result.cheapest}.</p>
      </div>

      <div className="card">
        <h2>Elasticity simulator</h2>
        <p className="hint">
          VM size: {sim.vmLabel}, {sim.capacity} req/s each. Scale-up delay: {sim.delayHours} hour.
        </p>
        <div className="stats">
          <div className="stat"><b>{sim.wastePercent}%</b>over-provisioning waste with fixed peak capacity</div>
          <div className="stat"><b>{inr(sim.saved)}</b>saved per month by scaling</div>
          <div className={sim.breachHours.length ? "stat bad" : "stat"}>
            <b>{sim.breachHours.length}</b>SLA breach hours per day
          </div>
        </div>

        <ElasticityChart sim={sim} />

        <div className="legend">
          <span><i className="dot" style={{ background: "#1d4e89" }} />Instances serving</span>
          <span><i className="dot" style={{ background: "#d64545" }} />Shortfall (scale-up delay)</span>
          <span><i className="dot" style={{ background: "#e08a00" }} />Fixed provisioning for peak</span>
        </div>
        <p className="hint">
          Fixed provisioning costs {inr(sim.fixedCost)} per month; scaling costs {inr(sim.scaledCost)}.
        </p>

        {sim.breachHours.length === 0 ? (
          <p>No SLA breaches: traffic never rises faster than the delay allows.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Breach hour</th><th>Needed</th><th>Serving</th><th>Shortfall</th></tr>
            </thead>
            <tbody>
              {sim.breachHours.map((b) => (
                <tr key={b.hour}>
                  <td>{String(b.hour).padStart(2, "0")}:00</td>
                  <td>{b.needed}</td>
                  <td>{b.serving}</td>
                  <td>{b.shortfall}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
            <div className="card">
        <h2>Break-even: on-premise vs cloud</h2>
        <p className="hint">
          Cloud line = cheapest cloud option ({result.breakEven.cloudOption}, {inr(result.breakEven.cloudMonthly)} per month).
          On-premise line = {result.breakEven.servers} server(s): {inr(result.breakEven.upfront)} upfront plus{" "}
          {inr(result.breakEven.upkeep)} per month upkeep.
        </p>
        <div className="stats" style={{ gridTemplateColumns: "1fr" }}>
          <div className="stat">
            <b>
              {result.breakEven.month === null
                ? `Never within ${result.breakEven.horizon / 12} years`
                : `Month ${result.breakEven.month}`}
            </b>
            {result.breakEven.month === null
              ? "Cloud stays cheaper for the whole period"
              : "On-premise becomes cheaper than cloud from this month"}
          </div>
        </div>
        <BreakEvenChart be={result.breakEven} />
        <div className="legend">
          <span><i className="dot" style={{ background: "#1d4e89" }} />Cloud (cumulative)</span>
          <span><i className="dot" style={{ background: "#e08a00" }} />On-premise (cumulative)</span>
        </div>
      </div>
    </>
  );
}