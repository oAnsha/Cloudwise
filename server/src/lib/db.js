import crypto from "node:crypto";
import pg from "pg";

const { Pool } = pg;

let pool = null;
let schemaReady = null;

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "DATABASE_URL is not configured. Add your Neon Free Postgres connection string in server/.env (local) or Render Environment Variables."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getPool() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  if (!pool) {
    const connectionString = process.env.DATABASE_URL.trim();
    const isLocal =
      connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

    pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }

  return pool;
}

async function ensureSchema(dbPool) {
  if (!schemaReady) {
    schemaReady = (async () => {
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          template_id TEXT,
          workload_json JSONB NOT NULL,
          estimate_json JSONB NOT NULL,
          recommended_service TEXT NOT NULL,
          recommended_deployment TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await dbPool.query(`
        CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
          ON scenarios (created_at DESC);
      `);
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}

function rowToScenario(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    templateId: row.template_id,
    workload: row.workload_json,
    estimate: row.estimate_json,
    recommendedService: row.recommended_service,
    recommendedDeployment: row.recommended_deployment,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function createScenario({ title, description, templateId, workload, estimate }) {
  const dbPool = getPool();
  await ensureSchema(dbPool);

  const id = crypto.randomBytes(5).toString("hex");
  const result = await dbPool.query(
    `
      INSERT INTO scenarios (
        id, title, description, template_id,
        workload_json, estimate_json,
        recommended_service, recommended_deployment
      )
      VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8)
      RETURNING *;
    `,
    [
      id,
      title,
      description,
      templateId,
      JSON.stringify(workload),
      JSON.stringify(estimate),
      estimate.recommendation.serviceModel,
      estimate.recommendation.deploymentModel,
    ]
  );

  return rowToScenario(result.rows[0]);
}

export async function listScenarios(limit = 50) {
  const dbPool = getPool();
  await ensureSchema(dbPool);

  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 100);
  const result = await dbPool.query(
    `SELECT * FROM scenarios ORDER BY created_at DESC LIMIT $1;`,
    [safeLimit]
  );

  return result.rows.map((row) => {
    const est = row.estimate_json;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      templateId: row.template_id,
      recommendedService: row.recommended_service,
      recommendedDeployment: row.recommended_deployment,
      users: est.workload.users,
      peakRps: est.trafficStats.peakRps,
      cheapestOptionLabel: est.recommendation.cheapestOptionLabel,
      cheapestMonthlyCost: est.recommendation.cheapestOptionMonthlyCost,
      slaBreachCount: est.elasticity.slaBreachCount,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  });
}

export async function getScenarioById(id) {
  const dbPool = getPool();
  await ensureSchema(dbPool);

  const result = await dbPool.query(`SELECT * FROM scenarios WHERE id = $1 LIMIT 1;`, [id]);
  if (result.rows.length === 0) return null;
  return rowToScenario(result.rows[0]);
}

export async function deleteScenarioById(id) {
  const dbPool = getPool();
  await ensureSchema(dbPool);

  const result = await dbPool.query(`DELETE FROM scenarios WHERE id = $1;`, [id]);
  return (result.rowCount ?? 0) > 0;
}
