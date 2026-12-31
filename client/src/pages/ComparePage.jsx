import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRightLeft } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { getScenario, listScenarios } from "../lib/api.js";
import { formatHour, formatINR, formatINRSmart, formatNumber, formatPct } from "../lib/format.js";
import { useTheme } from "../components/ThemeContext.jsx";

export function ComparePage() {
  const { isDark } = useTheme();
  const [searchParams] = useSearchParams();
  const [list, setList] = useState([]);
  const [idA, setIdA] = useState(searchParams.get("a") || "");
  const [idB, setIdB] = useState(searchParams.get("b") || "");
  const [scenarioA, setScenarioA] = useState(null);
  const [scenarioB, setScenarioB] = useState(null);
  const [error, setError] = useState(null);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    setLoadingList(true);
    setError(null);
    listScenarios()
      .then((data) => {
        const rows = data.scenarios || [];
        setList(rows);
        if (rows.length > 0 && !searchParams.get("a")) setIdA(rows[0].id);
        if (rows.length > 1 && !searchParams.get("b")) setIdB(rows[1].id);
      })
      .catch((err) => setError(err.message || "Failed to load scenarios."))
      .finally(() => setLoadingList(false));
  }, [searchParams]);

  useEffect(() => {
    if (!idA) return setScenarioA(null);
    getScenario(idA).then((d) => setScenarioA(d.scenario)).catch(() => setScenarioA(null));
  }, [idA]);

  useEffect(() => {
    if (!idB) return setScenarioB(null);
    getScenario(idB).then((d) => setScenarioB(d.scenario)).catch(() => setScenarioB(null));
  }, [idB]);

  const chartData =
    scenarioA && scenarioB
      ? scenarioA.estimate.costTable.map((rowA, idx) => ({
          name: rowA.label.replace(" (Bonus)", "*").replace(" Subscription", "").replace(" App Instance", ""),
          [scenarioA.title]: Math.round(rowA.totalMonthlyCost),
          [scenarioB.title]: Math.round(scenarioB.estimate.costTable[idx]?.totalMonthlyCost ?? 0),
        }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111319] dark:text-white">
          Compare Scenarios<span className="text-[#ab68e8]">.</span>
        </h1>
        <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8] mt-1">
          Side-by-side comparison of any two saved Neon Postgres scenarios.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-[#ffd13b]/60 bg-[#ffd13b]/15 text-sm text-[#6f4e00] dark:text-[#ffe180]">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed">{error}</p>
        </div>
      )}

      {!loadingList && list.length < 2 && !error && (
        <div className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-8 text-center space-y-3">
          <ArrowRightLeft className="h-8 w-8 mx-auto text-[#ab68e8]" />
          <h2 className="text-base font-extrabold text-[#111319] dark:text-white">
            Save at least 2 scenarios to compare
          </h2>
          <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8]">
            You currently have {list.length} saved scenario{list.length === 1 ? "" : "s"}.
          </p>
          <Link to="/" className="inline-block px-5 py-2.5 rounded-full bg-[#111319] dark:bg-white text-white dark:text-[#111319] text-sm font-bold">
            Go to Advisor
          </Link>
        </div>
      )}

      {list.length >= 2 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-[#141722] rounded-[1.5rem] border border-[#e6e5ef] dark:border-[#252a3b] p-4">
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#3b6cf7]">Scenario A</span>
            <select
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#e6e5ef] dark:border-[#2a3045] bg-[#faf9f7] dark:bg-[#0f121b] px-3 py-2 text-sm font-bold text-[#111319] dark:text-white"
            >
              <option value="">Select Scenario A…</option>
              {list.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ({item.recommendedService} · {item.recommendedDeployment})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#3ecf7c]">Scenario B</span>
            <select
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#e6e5ef] dark:border-[#2a3045] bg-[#faf9f7] dark:bg-[#0f121b] px-3 py-2 text-sm font-bold text-[#111319] dark:text-white"
            >
              <option value="">Select Scenario B…</option>
              {list.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ({item.recommendedService} · {item.recommendedDeployment})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {scenarioA && scenarioB && (
        <div className="space-y-6">
          <div className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 overflow-x-auto">
            <h2 className="text-base font-extrabold text-[#111319] dark:text-white mb-3">
              Key Metrics &amp; Recommendations
            </h2>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#e6e5ef] dark:border-[#252a3b] text-left text-xs uppercase tracking-wider text-[#555b6e] dark:text-[#9aa2b8]">
                  <th className="py-2 pr-3">Metric</th>
                  <th className="py-2 px-3 text-[#3b6cf7]">
                    <Link to={`/scenario/${scenarioA.id}`} className="hover:underline">{scenarioA.title}</Link>
                  </th>
                  <th className="py-2 px-3 text-[#3ecf7c]">
                    <Link to={`/scenario/${scenarioB.id}`} className="hover:underline">{scenarioB.title}</Link>
                  </th>
                  <th className="py-2 pl-3 text-right">Diff (B − A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeff6] dark:divide-[#202536]">
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[#555b6e] dark:text-[#9aa2b8]">Model</td>
                  <td className="py-2.5 px-3 font-bold">{scenarioA.recommendedService} + {scenarioA.recommendedDeployment}</td>
                  <td className="py-2.5 px-3 font-bold">{scenarioB.recommendedService} + {scenarioB.recommendedDeployment}</td>
                  <td className="py-2.5 pl-3 text-right opacity-50">—</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[#555b6e] dark:text-[#9aa2b8]">Users</td>
                  <td className="py-2.5 px-3 font-mono-num">{formatNumber(scenarioA.estimate.workload.users)}</td>
                  <td className="py-2.5 px-3 font-mono-num">{formatNumber(scenarioB.estimate.workload.users)}</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num">
                    {formatNumber(scenarioB.estimate.workload.users - scenarioA.estimate.workload.users)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[#555b6e] dark:text-[#9aa2b8]">Peak Traffic</td>
                  <td className="py-2.5 px-3 font-mono-num">{scenarioA.estimate.trafficStats.peakRps} req/s ({formatHour(scenarioA.estimate.trafficStats.peakHour)})</td>
                  <td className="py-2.5 px-3 font-mono-num">{scenarioB.estimate.trafficStats.peakRps} req/s ({formatHour(scenarioB.estimate.trafficStats.peakHour)})</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num">
                    {Math.round(scenarioB.estimate.trafficStats.peakRps - scenarioA.estimate.trafficStats.peakRps)} req/s
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[#555b6e] dark:text-[#9aa2b8]">Waste Avoided</td>
                  <td className="py-2.5 px-3 font-mono-num">{formatPct(scenarioA.estimate.elasticity.overProvisioningWastePct)}</td>
                  <td className="py-2.5 px-3 font-mono-num">{formatPct(scenarioB.estimate.elasticity.overProvisioningWastePct)}</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num">
                    {(scenarioB.estimate.elasticity.overProvisioningWastePct - scenarioA.estimate.elasticity.overProvisioningWastePct).toFixed(1)} pts
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[#555b6e] dark:text-[#9aa2b8]">SLA Breaches</td>
                  <td className="py-2.5 px-3 font-mono-num">{scenarioA.estimate.elasticity.slaBreachCount}h</td>
                  <td className="py-2.5 px-3 font-mono-num">{scenarioB.estimate.elasticity.slaBreachCount}h</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num">
                    {scenarioB.estimate.elasticity.slaBreachCount - scenarioA.estimate.elasticity.slaBreachCount}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[#555b6e] dark:text-[#9aa2b8]">Lowest Option / mo</td>
                  <td className="py-2.5 px-3 font-mono-num font-extrabold">{formatINRSmart(scenarioA.estimate.recommendation.cheapestOptionMonthlyCost)}</td>
                  <td className="py-2.5 px-3 font-mono-num font-extrabold">{formatINRSmart(scenarioB.estimate.recommendation.cheapestOptionMonthlyCost)}</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num font-extrabold">
                    {formatINRSmart(
                      scenarioB.estimate.recommendation.cheapestOptionMonthlyCost -
                        scenarioA.estimate.recommendation.cheapestOptionMonthlyCost
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 space-y-4">
            <h2 className="text-base font-extrabold text-[#111319] dark:text-white">
              Monthly Cost Comparison Chart
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: 8, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#262c40" : "#e6e5ef"} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? "#9aa2b8" : "#555b6e" }} interval={0} angle={-10} textAnchor="end" height={46} />
                  <YAxis tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} tick={{ fontSize: 11, fill: isDark ? "#9aa2b8" : "#555b6e" }} width={58} />
                  <Tooltip
                    formatter={(val) => formatINR(val)}
                    contentStyle={{
                      borderRadius: 16,
                      border: `1px solid ${isDark ? "#2f364f" : "#e6e5ef"}`,
                      backgroundColor: isDark ? "#141722" : "#ffffff",
                      color: isDark ? "#f4f5f9" : "#111319",
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey={scenarioA.title} fill="#3b6cf7" radius={[6, 6, 0, 0]} />
                  <Bar dataKey={scenarioB.title} fill="#3ecf7c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
