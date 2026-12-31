import "dotenv/config";
import express from "express";
import cors from "cors";
import { CLOUDWISE_CONFIG, IAAS_SIZES } from "./config/cloudwise.js";
import { calculateEstimate } from "./lib/calculator.js";
import {
  DatabaseNotConfiguredError,
  createScenario,
  deleteScenarioById,
  getScenarioById,
  isDatabaseConfigured,
  listScenarios,
} from "./lib/db.js";
import { DEFAULT_TEMPLATE, WORKLOAD_TEMPLATES } from "./lib/templates.js";
import { createScenarioSchema, workloadSchema } from "./lib/validation.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const ID_PATTERN = /^[a-zA-Z0-9_-]{4,32}$/;

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/+$/, "");
      if (
        allowedOrigins.includes(clean) ||
        clean === "http://localhost:5173" ||
        clean === "http://127.0.0.1:5173"
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json({ limit: "256kb" }));

app.get("/", (_req, res) => {
  res.json({
    service: "CloudWise API (Node.js + Express)",
    problem: CLOUDWISE_CONFIG.problem.number,
    endpoints: [
      "GET /health",
      "GET /api/config",
      "GET /api/estimate",
      "POST /api/estimate",
      "GET /api/scenarios",
      "POST /api/scenarios",
      "GET /api/scenarios/:id",
      "DELETE /api/scenarios/:id",
    ],
  });
});

app.get("/health", (_req, res) => {
  const rollNo = process.env.ROLL_NO?.trim() || CLOUDWISE_CONFIG.student.rollNoFallback;
  const rawCommit =
    process.env.RENDER_GIT_COMMIT?.trim() ||
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    process.env.GIT_COMMIT_SHA?.trim() ||
    "dev";

  res.set("Cache-Control", "no-store").json({
    roll_no: rollNo,
    problem: CLOUDWISE_CONFIG.problem.number,
    commit: rawCommit.slice(0, 7),
  });
});

app.get("/api/config", (_req, res) => {
  res.json({
    system: CLOUDWISE_CONFIG.system,
    rates: CLOUDWISE_CONFIG.rates,
    iaasSizes: IAAS_SIZES,
    rules: CLOUDWISE_CONFIG.rules,
    templates: WORKLOAD_TEMPLATES,
    dbConfigured: isDatabaseConfigured(),
  });
});

app.get("/api/estimate", (_req, res) => {
  res.json({
    endpoint: "POST /api/estimate",
    description:
      "Send a workload JSON payload to compute recommendation, rule trace, 30-day costs, elasticity (reactive + 1h pre-warmed), mixed-plan curve, and break-even analysis.",
    examplePayload: DEFAULT_TEMPLATE.workload,
  });
});

app.post("/api/estimate", (req, res) => {
  const parsed = workloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Workload validation failed.",
      details: parsed.error.flatten(),
    });
  }

  return res.status(200).json(calculateEstimate(parsed.data));
});

app.get("/api/scenarios", async (req, res) => {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error:
        "DATABASE_URL is not configured. Add your Neon Free Postgres connection string to server/.env or Render Environment Variables.",
      code: "DB_NOT_CONFIGURED",
      scenarios: [],
    });
  }

  const limit = Number(req.query.limit) || 50;
  const scenarios = await listScenarios(limit);
  return res.status(200).json({ scenarios });
});

app.post("/api/scenarios", async (req, res) => {
  const parsed = createScenarioSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Scenario validation failed.",
      details: parsed.error.flatten(),
    });
  }

  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error:
        "DATABASE_URL is not configured. Add your Neon Free Postgres connection string to server/.env or Render Environment Variables to save scenarios.",
      code: "DB_NOT_CONFIGURED",
    });
  }

  const workloadWithName = { ...parsed.data.workload, name: parsed.data.title };
  const estimate = calculateEstimate(workloadWithName);
  const scenario = await createScenario({
    title: parsed.data.title,
    description: parsed.data.description,
    templateId: parsed.data.templateId ?? null,
    workload: workloadWithName,
    estimate,
  });

  return res.status(201).json({
    scenario,
    sharePath: `/scenario/${scenario.id}`,
  });
});

app.get("/api/scenarios/:id", async (req, res) => {
  const { id } = req.params;
  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ error: "Invalid scenario ID." });
  }
  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error: "DATABASE_URL is not configured.",
      code: "DB_NOT_CONFIGURED",
    });
  }

  const scenario = await getScenarioById(id);
  if (!scenario) {
    return res.status(404).json({ error: "Scenario not found." });
  }
  return res.status(200).json({ scenario });
});

app.delete("/api/scenarios/:id", async (req, res) => {
  const { id } = req.params;
  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ error: "Invalid scenario ID." });
  }
  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error: "DATABASE_URL is not configured.",
      code: "DB_NOT_CONFIGURED",
    });
  }

  const deleted = await deleteScenarioById(id);
  if (!deleted) {
    return res.status(404).json({ error: "Scenario not found." });
  }
  return res.status(200).json({ deleted: true, id });
});

app.use((err, _req, res, _next) => {
  if (err instanceof DatabaseNotConfiguredError) {
    return res.status(503).json({ error: err.message, code: "DB_NOT_CONFIGURED" });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body." });
  }
  console.error("[cloudwise-api]", err?.message || err);
  const status = err?.message?.includes("CORS") ? 403 : 500;
  return res.status(status).json({ error: err?.message || "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`CloudWise API listening on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
