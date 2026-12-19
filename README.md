# CloudWise

## 1. Project overview

- **Project name:** CloudWise
- **Name:** Mukul Kumar
- **Roll number:** 2500320100739
- **Problem chosen:** Problem 2, CloudWise (service-model and cost advisor)
- **Summary (15 words or fewer):** Recommends a cloud service model, compares monthly costs and simulates elastic scaling.

## 2. System parameters

All parameters and the ABES Cloud rate card live in one file: **`config.js`** (project root).

| Parameter | Value | Key in `config.js` |
|---|---|---|
| Target utilisation | 70% per instance | `scaling.targetUtilisation` |
| Minimum instances | 1, at every hour | `scaling.minInstances` |
| Scale-up delay | 1 hour | `scaling.scaleUpDelayHours` |
| Hours in a month | 720 (30 days) | `hoursInMonth` |
| IaaS Small / Medium / Large | ₹4 / ₹8 / ₹16 per hour; 100 / 200 / 400 req/s | `rates.iaas` |
| Reserved IaaS | 40% off, charged for all 720 hours | `rates.reservedDiscount` |
| PaaS | ₹6 per hour, 150 req/s | `rates.paas` |
| SaaS | ₹150 per user per month | `rates.saasPerUserPerMonth` |
| On-premise | ₹2,40,000 over 36 months + ₹3,000 per month, 400 req/s | `rates.onPrem` |
| Storage / Data transfer out | ₹2 per GB-month / ₹5 per GB | `rates.storagePerGbMonth`, `rates.transferPerGb` |
| "Spiky traffic" threshold (my own rule) | peak >= 2 x average | `rules.spikyPeakToAvg` |
| Break-even chart length | 120 months | `breakEvenHorizonMonths` |

Formula: `instances = max(minInstances, ceil(requests per second / (capacity x targetUtilisation)))`.

## 3. Technical architecture

![Architecture diagram](docs/architecture.png)

| Layer | Technology | Where it runs | Service model | Why |
|---|---|---|---|---|
| Frontend | Next.js (React) pages, plain SVG charts | Vercel | PaaS | I push code; Vercel builds, hosts, serves over HTTPS and handles the servers. |
| Backend | Next.js API routes (`/api/*`, `/health`) | Vercel serverless functions | PaaS (function-as-a-service) | No server to manage; runs only when called and scales with requests. |
| Database | Neon Postgres (table `scenarios`) | Neon cloud, Singapore | Managed database (PaaS / DBaaS) | Neon runs, backs up and scales the database. Only workload inputs are stored. |
| Object storage | Not used | - | - | Not needed for this problem. |
| Code | GitHub (public repo) | GitHub | SaaS | Vercel redeploys automatically on every push. |

**Deployment model:** public cloud (Vercel and Neon are shared, provider-owned infrastructure).

**Stateless:** the app keeps nothing in server memory or on disk. Saved scenarios go to Neon, so a restart or redeploy loses no data. Calculations are pure functions in `lib/`, so the same code serves the API, the scenario pages and the comparison page.

**Design choice:** only the workload (inputs) is saved, not the results. When a scenario is opened, results are recalculated from `config.js`, so a rate change applies to old scenarios too.

## 4. Proof of zero cost

| Service | Plan used |
|---|---|
| Vercel | Hobby (free) |
| Neon | Free plan |
| GitHub | Free, public repository |

No credit or debit card was entered and no paid plan or trial was started on any service.

## 5. Scaling to 800 users

If all 800 students open the app at the same time:

- **Frontend and calculation (`/api/estimate`):** Vercel serves pages from its network and runs each API call in its own serverless function, so 800 simultaneous requests are handled in parallel. The calculation is a few milliseconds of CPU with no database call.
- **What fails first:** the free-tier limits. The database is the first real bottleneck: every saved-scenario page, the saved list and the compare page query Neon, whose free plan has limited compute-hours and scales to zero after 5 minutes idle (the first query after idle is slower). Next, Vercel Hobby has monthly limits (about 100,000 function calls and 100 GB-hours), and over the limit the project pauses rather than being billed.
- **How elasticity would handle it:** serverless functions already scale out automatically. For the database, I would use Neon's pooled connection and a paid compute size that scales up, add caching for `/api/scenarios` (a list that rarely changes), and pre-compute results for popular scenarios. Because the app is stateless, more instances can be added without changing code.

## 6. Setup and API

### Run locally

```bash
git clone https://github.com/MukulKumar29/cloudwise.git
cd cloudwise
npm install
cp .env.example .env.local     # then put your Neon connection string in .env.local
npm run dev
```

Open http://localhost:3000. Create the table once in the Neon SQL Editor:

```sql
CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  workload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Environment variables (`.env.example`)

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string (set in Vercel project settings, never committed) |

### API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | `{ "roll_no", "problem", "commit" }`, the live commit hash |
| POST | `/api/estimate` | Takes a workload, returns cost breakdown, recommendation, elasticity simulation and break-even |
| POST | `/api/scenarios` | Saves a workload; returns `{ id, name, url }` (status 201) |
| GET | `/api/scenarios` | Lists the 50 most recent saved scenarios |
| GET | `/api/scenarios/{id}` | Returns one scenario with its full analysis (400 bad id, 404 not found) |

Pages: `/` (advisor), `/how-we-decide`, `/scenarios`, `/scenario/{id}`, `/compare`.

### `POST /api/estimate`

Request:

```json
{
  "users": 100,
  "traffic": [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
  "storageGb": 50,
  "dataOutGb": 20,
  "needsOsControl": false,
  "dataOnCampus": false
}
```

`traffic` is exactly 24 numbers (requests per second for hours 0 to 23). All numbers must be >= 0.

Response (shortened):

```json
{
  "options": [
    { "option": "On-demand IaaS", "compute": 5760, "storage": 100, "transfer": 100, "total": 5960, "vmSize": "small" },
    { "option": "Reserved IaaS", "compute": 3456, "storage": 100, "transfer": 100, "total": 3656 },
    { "option": "PaaS", "compute": 4320, "storage": 100, "transfer": 100, "total": 4520 },
    { "option": "SaaS", "compute": 15000, "storage": 0, "transfer": 0, "total": 15000 },
    { "option": "On-premise", "compute": 9666.67, "storage": 0, "transfer": 0, "total": 9666.67 }
  ],
  "cheapest": "Reserved IaaS",
  "recommendation": { "serviceModel": "PaaS", "deploymentModel": "Public", "reasons": ["..."] },
  "simulation": { "needed": [], "serving": [], "wastePercent": 0, "saved": 0, "breachHours": [] },
  "breakEven": { "month": null, "points": [] }
}
```

Invalid input returns status 400 with `{ "error": "Invalid workload", "details": [ ... ] }`.

### Assumptions

1. The 24 traffic values describe one day and repeat for all 30 days.
2. On-demand IaaS picks the cheapest of Small, Medium and Large. Reserved IaaS buys enough instances for the peak and pays for all 720 hours at 40% off.
3. SaaS includes storage and transfer. On-premise has no per-GB charges (own hardware); servers are added if peak traffic exceeds one server.
4. Fixed provisioning in the elasticity simulator is priced at the on-demand rate, so the saving shown comes only from scaling.
5. Scale-down is instant; scale-up takes the configured delay, so an hour with fewer serving than needed instances counts as an SLA breach.
6. The break-even chart uses real cash flow (full upfront payment), while the cost table spreads the on-premise price over 36 months.
7. There is no login, so anyone with a scenario link can open it, and the saved list shows all scenarios.
8. The "community" deployment model is not recommended automatically.

## 7. Important links

- Live demo: https://cloudwise-beryl.vercel.app
- Health check: https://cloudwise-beryl.vercel.app/health
- GitHub repository: https://github.com/MukulKumar29/cloudwise
- Demo video: https://drive.google.com/file/d/11laKMYBnLVmKXWSAWppGrdh0yKZDN7xV/view?usp=sharing

## 8. Declaration

This work is my own individual work, done within the 48 hours. AI tools used: [Claude, e.g. "Claude (Anthropic) for explanations, code guidance and README drafting; I tested, understood and can explain every file"].
