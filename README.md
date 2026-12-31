# CloudWise — Service-Model, Cost Advisor & Elasticity Simulator

## 1. Project Overview
- **Project Name:** CloudWise (React + Node.js/Express + Neon Postgres)
- **Student Name:** `REPLACE_WITH_YOUR_FULL_NAME`
- **University Roll Number:** `REPLACE_WITH_YOUR_ROLL_NO`
- **Section:** `REPLACE_WITH_YOUR_SECTION` (CSE 1 / CSE 2 / CSE 3 / CSE AIML / CSE DS)
- **Problem Chosen:** Problem 2 — CloudWise (Cloud Hackathon 2026 · Fundamental Cloud Computing `25VA302`)
- **Summary (≤15 words):** Advises cloud service/deployment models, compares ABES Cloud costs, and simulates 24-hour elastic scaling.

---

## 2. System Parameters
All problem parameters and ABES Cloud rate-card values live in **one single config file**: [`server/src/config/cloudwise.js`](server/src/config/cloudwise.js). The React frontend loads them from `GET /api/config` and evaluates workloads through `POST /api/estimate`, so changing any parameter on the backend updates the entire app immediately.

| Parameter | Value | Config Path |
| :--- | :--- | :--- |
| Target utilisation | `70%` (`0.7`) per instance | `CLOUDWISE_CONFIG.system.targetUtilisation` |
| Minimum instances | `1` at every hour | `CLOUDWISE_CONFIG.system.minInstances` |
| Scale-up delay | `1 hour` (new instance serves traffic next hour) | `CLOUDWISE_CONFIG.system.scaleUpDelayHours` |
| Billing month | `30 days` (`720 hours`) | `CLOUDWISE_CONFIG.system.daysPerMonth` / `hoursPerMonth` |
| IaaS VM Small | ₹4/hr · 100 req/s (2 vCPU, 4 GB) | `CLOUDWISE_CONFIG.rates.iaas.small` |
| IaaS VM Medium | ₹8/hr · 200 req/s (4 vCPU, 8 GB) | `CLOUDWISE_CONFIG.rates.iaas.medium` |
| IaaS VM Large | ₹16/hr · 400 req/s (8 vCPU, 16 GB) | `CLOUDWISE_CONFIG.rates.iaas.large` |
| Reserved IaaS | `40%` off, charged all `720 hrs/mo` | `CLOUDWISE_CONFIG.rates.reservedDiscount` |
| PaaS app instance | ₹6/hr · 150 req/s (scales 1 at a time) | `CLOUDWISE_CONFIG.rates.paas` |
| SaaS subscription | ₹150/user/month · unlimited | `CLOUDWISE_CONFIG.rates.saas` |
| On-premise server (= VM Large) | ₹2,40,000 over 36 mo + ₹3,000/mo upkeep · 400 req/s | `CLOUDWISE_CONFIG.rates.onPremise` |
| Storage | ₹2 / GB-month | `CLOUDWISE_CONFIG.rates.storagePerGbMonth` |
| Data transfer out | ₹5 / GB | `CLOUDWISE_CONFIG.rates.dataTransferOutPerGb` |

Instance sizing formula: `instancesNeeded(hour) = max(1, ceil(reqPerSec ÷ (instanceCapacity × 0.70)))`

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture.svg)

| Layer | Technology & Host | Service Model | Why |
| :--- | :--- | :--- | :--- |
| **Frontend (UI)** | React 19 + Vite + Tailwind CSS + Recharts + jsPDF on **Vercel Hobby** (`client/`) | **PaaS** | Global edge CDN, HTTPS, SPA routing via `client/vercel.json`, automatic Git deploys. |
| **Backend (API)** | Node.js + Express 5 (`server/`) on **Render Free** | **PaaS** | Managed Node runtime, auto-HTTPS, zero OS patching; auto-injects `RENDER_GIT_COMMIT` for `/health`. |
| **Database** | **Neon Free Postgres** (`pg` pool) | **PaaS (DBaaS)** | Serverless Postgres (1 GB, no expiry, scale-to-zero) storing saved scenarios and JSONB estimates. |
| **Object Storage** | Not required | — | PDF reports are generated client-side with `jsPDF`. |
| **Code & CI/CD** | **GitHub** (public repository) | **SaaS** | Version control, commit history, and webhook auto-deploys to Vercel and Render. |

**Stateless design:** Zero important state lives in Express memory or Render's ephemeral disk; all saved scenarios persist in Neon Postgres.

---

## 4. Proof of Zero Cost
- **Vercel Hobby** — ₹0/month (personal/non-commercial tier, pauses instead of billing).
- **Render Free** — ₹0/month (750 instance hrs/month; sleeps after 15 min idle, ~1 min wake).
- **Neon Free Postgres** — ₹0/month (1 GB storage, 100 compute-hours, no expiry).
- **GitHub Free** — ₹0/month (public repository).
- **Confirmation:** *No credit or debit card was entered on any platform, and no paid plan or trial upgrade was started.*

---

## 5. Scaling to 800 Users
If all **800 students** hit CloudWise simultaneously:
- **What handles it first:** Vercel's CDN serves the React bundle statically with virtually no bottleneck.
- **What fails first:** A single **Render Free** Node.js instance (512 MB RAM, shared CPU) waking from sleep or handling bursts, followed by **Neon Free Postgres** connection limits when many users save scenarios concurrently.
- **How elasticity fixes it:**
  1. Switch Render to autoscaling horizontal instances behind a load balancer for stateless Express compute.
  2. Use Neon's **pooled `-pooler` connection string** (PgBouncer) to multiplex short-lived API queries onto Postgres.
  3. Cache read-heavy `GET /api/config` and immutable `GET /api/scenarios/:id` responses via HTTP cache headers / CDN.

---

## 6. Setup and API

### Local Setup (2 terminals)
```bash
# 1. Backend (Express + Neon)
cd server
npm install
cp .env.example .env      # fill in DATABASE_URL and ROLL_NO
npm run dev               # runs on http://localhost:5000

# 2. Frontend (React + Vite)
cd client
npm install
npm run dev               # runs on http://localhost:5173 (proxies /api & /health to :5000)
```

Verify math formulas locally:
```bash
cd server && npm run verify:math
```

### Deployment (Vercel + Render + Neon)
1. **Neon:** Create a free project (no card) and copy the **pooled** Postgres `DATABASE_URL`.
2. **Render:** Create a **Web Service** from your public GitHub repo (or use `render.yaml`) with Root Directory `server`, Build `npm install`, Start `npm start`. Set env vars: `DATABASE_URL`, `ROLL_NO`, and `FRONTEND_URL` (your Vercel URL).
3. **Vercel:** Import the same repo with Root Directory `client`, Framework `Vite`. Set env var `VITE_API_URL` to your Render URL (no trailing slash). `client/vercel.json` handles SPA refresh on `/scenario/:id`.

### Environment Variables
| File | Variable | Purpose |
| :--- | :--- | :--- |
| `server/.env.example` | `PORT` | Local server port (default `5000`; Render sets automatically) |
| `server/.env.example` | `DATABASE_URL` | Neon Free Postgres connection string |
| `server/.env.example` | `ROLL_NO` | Roll number returned by `GET /health` |
| `server/.env.example` | `FRONTEND_URL` | Allowed CORS origin(s) for Vercel frontend |
| `server/.env.example` | `GIT_COMMIT_SHA` | Optional local fallback; Render injects `RENDER_GIT_COMMIT` |
| `client/.env.example` | `VITE_API_URL` | Deployed Render backend base URL (blank locally) |

### REST API Endpoints (Express)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Mandatory health check returning `{ "roll_no", "problem": 2, "commit" }` |
| `GET` | `/api/config` | Returns system params, rate card, rules, and 7 templates |
| `GET` | `/api/estimate` | Returns endpoint usage docs and sample JSON payload |
| `POST` | `/api/estimate` | Computes costs, rule trace (`S1–D4`), elasticity (reactive + 1h pre-warmed), mixed-plan curve & break-even JSON |
| `GET` | `/api/scenarios` | Lists saved scenarios from Neon Postgres |
| `POST` | `/api/scenarios` | Saves scenario to Neon Postgres and returns `sharePath: /scenario/:id` |
| `GET` | `/api/scenarios/:id` | Fetches one saved scenario |
| `DELETE` | `/api/scenarios/:id` | Deletes one saved scenario |

### Bonus & Polish Features Implemented
1. **On-Premise vs. Cloud Break-Even Chart** (60-month CapEx + OpEx vs cloud options)
2. **Mixed Plan Auto-Optimizer + U-Curve Proof** (reserved base VMs + on-demand burst + optimality curve across `r = 0..peak`)
3. **One-Click PDF Scenario Report Export** (lazy-loaded client-side `jsPDF` + `jspdf-autotable`)
4. **Predictive 1-Hour Pre-Warming Toggle** (eliminates SLA breaches live and shows exact extra ₹/month cost)
5. **Live "Trace Rules (S1–D4)" Drawer** (shows matched / selected / skipped rules with current numbers)
6. **7 Preset Templates & Fork/Edit Flow** (*College ERP*, *Food Delivery*, *Exam Result Portal*, *Startup SaaS MVP*, *Steady Analytics*, *ABES TechFest*, *AKTU Shared Lab*) + Day / Night mode

---

## 7. Important Links
- **Live Frontend (Vercel):** `REPLACE_WITH_VERCEL_URL`
- **Backend `/health` (Render):** `REPLACE_WITH_RENDER_URL/health`
- **Public GitHub Repository:** `REPLACE_WITH_GITHUB_REPO_URL`
- **Demo Video (2–3 min, unlisted):** `REPLACE_WITH_VIDEO_URL`
- **Architecture Diagram:** [`docs/architecture.svg`](docs/architecture.svg) · [`docs/architecture.png`](docs/architecture.png)
- **Workflow Diagram:** [`docs/workflow.svg`](docs/workflow.svg) · [`docs/workflow.png`](docs/workflow.png)

---

## 8. Declaration
I declare that this submission is my own individual work completed within the 48-hour hackathon window, and I can explain every file and make live changes during the viva.

**AI Tools Used:** Antigravity (Google DeepMind) was used to assist with scaffolding the React/Express/Neon codebase, implementing the cost/elasticity math module, charts, PDF export, and documentation.
