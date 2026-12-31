import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ExternalLink, GitCompareArrows, Plus, Trash2 } from "lucide-react";
import { deleteScenario, listScenarios } from "../lib/api.js";
import { formatDateShort, formatINRSmart, formatNumber } from "../lib/format.js";

const STRIPE_COLORS = ["#3b6cf7", "#ff6b35", "#3ecf7c", "#ab68e8", "#ffd13b"];

export function ScenariosPage() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listScenarios()
      .then((data) => setScenarios(data.scenarios || []))
      .catch((err) => {
        setError(err.message || "Failed to load scenarios.");
        setScenarios([]);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(id) {
    setDeletingId(id);
    try {
      await deleteScenario(id);
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message || "Could not delete scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111319] dark:text-white">
            Saved Scenarios<span className="text-[#3b6cf7]">.</span>
          </h1>
          <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8] mt-1">
            Persisted in Neon Postgres. Each scenario has a shareable{" "}
            <code className="font-mono-num text-xs bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded">
              /scenario/:id
            </code>{" "}
            URL.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/compare"
            className="cw-pill-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#e6e5ef] dark:border-[#2a3045] bg-white dark:bg-[#1a1e2e] text-xs font-bold text-[#111319] dark:text-white"
          >
            <GitCompareArrows className="h-4 w-4 text-[#ab68e8]" />
            Compare Two
          </Link>
          <Link
            to="/"
            className="cw-pill-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111319] dark:bg-white text-xs font-bold text-white dark:text-[#111319]"
          >
            <Plus className="h-4 w-4 text-[#3ecf7c]" />
            New Scenario
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-[#ffd13b]/60 bg-[#ffd13b]/15 text-sm text-[#6f4e00] dark:text-[#ffe180]">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Neon Database Notice</div>
            <p className="text-xs leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-44 rounded-[1.5rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 animate-pulse"
            />
          ))}
        </div>
      ) : scenarios.length === 0 && !error ? (
        <div className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-10 text-center space-y-3">
          <h2 className="text-base font-extrabold text-[#111319] dark:text-white">
            No saved scenarios yet
          </h2>
          <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8] max-w-md mx-auto">
            Model a workload on the Advisor page and click <strong>Save Scenario to Neon DB</strong>.
          </p>
          <Link
            to="/"
            className="cw-pill-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#111319] dark:bg-white text-sm font-bold text-white dark:text-[#111319]"
          >
            Open Advisor
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((s, idx) => (
            <article
              key={s.id}
              className="relative overflow-hidden rounded-[1.5rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 flex flex-col justify-between gap-4 hover:border-[#3b6cf7] transition-colors"
            >
              <span
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: STRIPE_COLORS[idx % STRIPE_COLORS.length] }}
              />
              <div className="space-y-2 pt-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/scenario/${s.id}`}
                      className="text-base font-extrabold text-[#111319] dark:text-white hover:text-[#3b6cf7]"
                    >
                      {s.title}
                    </Link>
                    <div className="text-[11px] font-mono-num text-[#7a8094] dark:text-[#7c849d]">
                      ID: {s.id} · {formatDateShort(s.createdAt)}
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#3b6cf7]/12 text-[#2552d4] dark:text-[#86a9ff]">
                    {s.recommendedService} · {s.recommendedDeployment}
                  </span>
                </div>

                {s.description && (
                  <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8] line-clamp-2">{s.description}</p>
                )}

                <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                  <div className="rounded-xl bg-[#faf9f7] dark:bg-[#0f121b] p-2">
                    <div className="text-[10px] text-[#7a8094]">Users</div>
                    <div className="font-bold font-mono-num text-[#111319] dark:text-white">
                      {formatNumber(s.users)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#faf9f7] dark:bg-[#0f121b] p-2">
                    <div className="text-[10px] text-[#7a8094]">Peak req/s</div>
                    <div className="font-bold font-mono-num text-[#111319] dark:text-white">
                      {formatNumber(s.peakRps)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#faf9f7] dark:bg-[#0f121b] p-2">
                    <div className="text-[10px] text-[#7a8094]">Breaches</div>
                    <div
                      className={`font-bold font-mono-num ${
                        s.slaBreachCount > 0 ? "text-[#ff6b35]" : "text-[#3ecf7c]"
                      }`}
                    >
                      {s.slaBreachCount}h
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#efeff6] dark:border-[#202536]">
                <div>
                  <div className="text-[10px] text-[#7a8094] uppercase font-bold">Lowest / mo</div>
                  <div className="text-sm font-extrabold font-mono-num text-[#111319] dark:text-white">
                    {formatINRSmart(s.cheapestMonthlyCost)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/scenario/${s.id}`}
                    className="cw-pill-btn inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#111319] dark:bg-white text-xs font-bold text-white dark:text-[#111319]"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === s.id}
                    onClick={() => handleDelete(s.id)}
                    className="p-2 rounded-full border border-[#e6e5ef] dark:border-[#2a3045] text-[#555b6e] dark:text-[#9aa2b8] hover:text-[#ff6b35] hover:border-[#ff6b35] disabled:opacity-50 cursor-pointer"
                    title="Delete scenario"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
