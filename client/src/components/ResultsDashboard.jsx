import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Layers,
  ShieldCheck,
  TrendingDown,
  Zap,
} from "lucide-react";
import { formatHour, formatINRSmart, formatNumber, formatPct } from "../lib/format.js";
import {
  BreakEvenChart,
  ElasticityChart,
  MixedPlanChart,
  MixedPlanCurveChart,
  MonthlyCostStackedChart,
} from "./CostCharts.jsx";
import { ScenarioActions } from "./ScenarioActions.jsx";

const ELASTICITY_TABS = [
  { key: "iaas-small", label: "IaaS Small" },
  { key: "iaas-medium", label: "IaaS Medium" },
  { key: "iaas-large", label: "IaaS Large" },
  { key: "paas", label: "PaaS" },
];

export function ResultsDashboard({ estimate, title, description, shareUrl, updating }) {
  const defaultSimKey = `iaas-${estimate.selectedIaasOnDemandSize}`;
  const [simModelOverride, setSimModelOverride] = useState(null);
  const [preWarm, setPreWarm] = useState(false);
  const [showRuleTrace, setShowRuleTrace] = useState(false);

  const activeSimKey = simModelOverride ?? defaultSimKey;
  const activeSim = estimate.elasticityByModel[activeSimKey];
  const { recommendation: rec, mixedPlan, breakEven, trafficStats } = estimate;

  const displayedBreaches = preWarm ? 0 : activeSim.slaBreachCount;
  const displayedSavings = preWarm ? activeSim.preWarmSavingsVsFixed : activeSim.moneySavedPerMonth;
  const displayedWaste = preWarm ? activeSim.preWarmWasteAvoidedPct : activeSim.overProvisioningWastePct;

  return (
    <div className={`space-y-6 transition-opacity ${updating ? "opacity-75" : "opacity-100"}`}>
      {/* Recommendation Hero + Live Rule Trace Drawer */}
      <section className="print-card relative overflow-hidden rounded-[1.75rem] border border-[#e6e5ef] dark:border-[#2a3045] bg-[#111319] dark:bg-[#161a28] text-white p-6 shadow-[0_18px_45px_-20px_rgba(17,19,25,0.45)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-gradient-to-br from-[#ab68e8]/45 via-[#3b6cf7]/40 to-[#3ecf7c]/30 blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-24 -bottom-8 w-28 h-28 rounded-full bg-[#ff6b35]/35 blur-lg"
        />

        <div className="relative space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3ecf7c] text-[#111319]">
                  <Award className="h-3.5 w-3.5" />
                  Recommended Model
                </span>
                <span className="text-slate-300 font-mono-num">
                  Peak {formatNumber(trafficStats.peakRps)} req/s @ {formatHour(trafficStats.peakHour)} · {trafficStats.peakToAvgRatio}x
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em]">
                {rec.serviceModel}{" "}
                <span className="text-[#ffd13b] font-light">+</span>{" "}
                {rec.deploymentModel} Cloud<span className="text-[#ff6b35]">.</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                <strong className="text-white">Service ({rec.serviceRuleId}):</strong> {rec.serviceReason}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                <strong className="text-white">Deployment ({rec.deploymentRuleId}):</strong> {rec.deploymentReason}
              </p>
            </div>

            <div className="shrink-0 flex flex-col items-start lg:items-end gap-3">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md px-5 py-3.5 ring-1 ring-white/15 min-w-[215px]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#ffd13b]">
                  Lowest Monthly Option
                </div>
                <div className="text-2xl font-extrabold font-mono-num mt-0.5">
                  {formatINRSmart(rec.cheapestOptionMonthlyCost)}
                  <span className="text-xs font-normal text-slate-300"> / mo</span>
                </div>
                <div className="text-xs text-slate-200 mt-0.5">{rec.cheapestOptionLabel}</div>
              </div>
              <div className="flex items-center gap-3 no-print">
                {rec.ruleEvaluations?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowRuleTrace((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-white/12 hover:bg-white/20 text-white cursor-pointer"
                  >
                    Trace rules (S1–D4)
                    {showRuleTrace ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                )}
                <Link
                  to="/how-we-decide"
                  className="text-xs font-semibold text-[#ffd13b] hover:text-white underline underline-offset-4"
                >
                  All rules →
                </Link>
              </div>
            </div>
          </div>

          {showRuleTrace && rec.ruleEvaluations?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-4 border-t border-white/15 no-print">
              {rec.ruleEvaluations.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl px-3 py-2 text-xs border ${
                    r.selected
                      ? "bg-[#3ecf7c]/20 border-[#3ecf7c]/60 text-white"
                      : r.matched
                      ? "bg-white/8 border-white/20 text-slate-200"
                      : "bg-white/[0.03] border-white/10 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num font-bold">
                      {r.id} · {r.outcome}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        r.selected
                          ? "bg-[#3ecf7c] text-[#111319]"
                          : r.matched
                          ? "bg-[#ffd13b]/25 text-[#ffd13b]"
                          : "bg-white/10 text-slate-400"
                      }`}
                    >
                      {r.selected ? "Selected" : r.matched ? "Matched (lower priority)" : "Skipped"}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono-num opacity-85 mt-1">{r.evidence}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-extrabold text-[#111319] dark:text-white">
          {title || estimate.workload.name} — Cost &amp; Elasticity Breakdown
          {updating && <span className="ml-2 text-xs font-semibold text-[#3b6cf7]">Updating…</span>}
        </h3>
        <ScenarioActions
          estimate={estimate}
          title={title}
          description={description}
          shareUrl={shareUrl}
        />
      </div>

      {/* KPI cards */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="print-card rounded-[1.4rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-4 relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-1 bg-[#3ecf7c]" />
          <div className="flex items-center justify-between text-xs font-bold text-[#555b6e] dark:text-[#9aa2b8]">
            <span>Waste Avoided</span>
            <TrendingDown className="h-4 w-4 text-[#3ecf7c]" />
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#111319] dark:text-white mt-1.5">
            {formatPct(displayedWaste)}
          </div>
          <div className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
            {preWarm ? "with 1h pre-warming" : `vs fixed peak (${activeSim.peakInstances} inst.)`}
          </div>
        </div>

        <div className="print-card rounded-[1.4rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-4 relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-1 bg-[#3b6cf7]" />
          <div className="flex items-center justify-between text-xs font-bold text-[#555b6e] dark:text-[#9aa2b8]">
            <span>Saved by Scaling</span>
            <Zap className="h-4 w-4 text-[#3b6cf7]" />
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#111319] dark:text-white mt-1.5">
            {formatINRSmart(displayedSavings)}
          </div>
          <div className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
            per 30 days ({activeSim.modelLabel.split(" (")[0]})
          </div>
        </div>

        <div className="print-card rounded-[1.4rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-4 relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-1 bg-[#ff6b35]" />
          <div className="flex items-center justify-between text-xs font-bold text-[#555b6e] dark:text-[#9aa2b8]">
            <span>SLA Breaches</span>
            <Clock className={`h-4 w-4 ${displayedBreaches > 0 ? "text-[#ff6b35]" : "text-[#3ecf7c]"}`} />
          </div>
          <div
            className={`text-2xl font-extrabold font-mono-num mt-1.5 ${
              displayedBreaches > 0
                ? "text-[#e54815] dark:text-[#ff8f66]"
                : "text-[#1e9e56] dark:text-[#5fe396]"
            }`}
          >
            {displayedBreaches} hr{displayedBreaches === 1 ? "" : "s"}
          </div>
          <div className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
            {preWarm ? "eliminated by pre-warming!" : `from ${estimate.systemParameters.scaleUpDelayHours}h scale-up delay`}
          </div>
        </div>

        <div className="print-card rounded-[1.4rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-4 relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-1 bg-[#ab68e8]" />
          <div className="flex items-center justify-between text-xs font-bold text-[#555b6e] dark:text-[#9aa2b8]">
            <span>Break-Even</span>
            <Layers className="h-4 w-4 text-[#ab68e8]" />
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#111319] dark:text-white mt-1.5">
            {breakEven.breakEvenMonthVsCheapestCloud !== null
              ? `Month ${breakEven.breakEvenMonthVsCheapestCloud}`
              : `>${breakEven.horizonMonths} mo`}
          </div>
          <div className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5 truncate" title={breakEven.cheapestCloudLabel}>
            vs {breakEven.cheapestCloudLabel}
          </div>
        </div>
      </section>

      {/* Monthly cost comparison */}
      <section className="print-card rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#111319] dark:text-white">
              Monthly Cost Comparison (30 Days · 720 Hours)
            </h3>
            <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8]">
              Compute, storage (₹2/GB-mo), and data transfer out (₹5/GB) shown separately.
            </p>
          </div>
          <span className="text-[11px] font-bold font-mono-num px-3 py-1 rounded-full bg-[#ab68e8]/15 text-[#7c35bf] dark:text-[#d5a8ff] self-start">
            Storage {formatINRSmart(estimate.storageCost)} · Transfer {formatINRSmart(estimate.transferCost)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#e6e5ef] dark:border-[#252a3b] text-left text-[11px] uppercase tracking-wider text-[#555b6e] dark:text-[#9aa2b8]">
                <th className="py-2.5 pr-3 font-bold">Option</th>
                <th className="py-2.5 px-3 font-bold text-right">Compute / License</th>
                <th className="py-2.5 px-3 font-bold text-right">Storage</th>
                <th className="py-2.5 px-3 font-bold text-right">Transfer Out</th>
                <th className="py-2.5 pl-3 font-bold text-right">Total / Month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff6] dark:divide-[#202536]">
              {estimate.costTable.map((row) => {
                const isCheapest = row.id === rec.cheapestOptionId;
                return (
                  <tr
                    key={row.id}
                    className={
                      isCheapest
                        ? "bg-[#3ecf7c]/12 dark:bg-[#3ecf7c]/12"
                        : "hover:bg-[#faf9f7] dark:hover:bg-white/[0.03]"
                    }
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#111319] dark:text-white">{row.label}</span>
                        {isCheapest && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3ecf7c] text-[#111319] uppercase tracking-wide">
                            Cheapest
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">{row.subtitle}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-[#111319] dark:text-[#e2e6f3] whitespace-nowrap">
                      {formatINRSmart(row.computeCost)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-[#555b6e] dark:text-[#9aa2b8] whitespace-nowrap">
                      {row.storageCost === 0 && row.meta?.storageNote ? (
                        <span title={row.meta.storageNote} className="opacity-60">₹0*</span>
                      ) : (
                        formatINRSmart(row.storageCost)
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-[#555b6e] dark:text-[#9aa2b8] whitespace-nowrap">
                      {row.transferCost === 0 && row.meta?.transferNote ? (
                        <span title={row.meta.transferNote} className="opacity-60">₹0*</span>
                      ) : (
                        formatINRSmart(row.transferCost)
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono-num font-extrabold text-[#111319] dark:text-white whitespace-nowrap">
                      {formatINRSmart(row.totalMonthlyCost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8]">
          * SaaS bundles storage and egress into ₹150/user/month. On-premise uses local disks &amp; campus LAN (amortised CapEx{" "}
          <span className="font-mono-num">{formatINRSmart(estimate.costs.onPremise.meta.amortizedCapex)}/mo</span> + power/upkeep{" "}
          <span className="font-mono-num">{formatINRSmart(estimate.costs.onPremise.meta.powerUpkeep)}/mo</span>).
        </p>

        <MonthlyCostStackedChart costTable={estimate.costTable} />

        <div className="pt-4 border-t border-[#e6e5ef] dark:border-[#252a3b]">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#555b6e] dark:text-[#9aa2b8] mb-2.5 flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-[#3b6cf7]" />
            IaaS VM Size Breakdown (Small / Medium / Large)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {estimate.iaasSizes.map((tier) => {
              const highlight =
                tier.size === estimate.selectedIaasOnDemandSize ||
                tier.size === estimate.selectedIaasReservedSize;
              return (
                <div
                  key={tier.size}
                  className={`rounded-2xl border p-3.5 text-xs ${
                    highlight
                      ? "border-[#3b6cf7]/40 bg-[#3b6cf7]/8 dark:bg-[#3b6cf7]/12"
                      : "border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#111319] dark:text-white">{tier.label}</span>
                    <span className="font-mono-num text-[#555b6e] dark:text-[#9aa2b8]">{tier.capacityRps} req/s</span>
                  </div>
                  <div className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
                    {tier.specs} · ₹{tier.onDemandRate}/hr (res: ₹{tier.reservedRate}/hr)
                  </div>
                  <div className="mt-2.5 space-y-1 font-mono-num">
                    <div className="flex justify-between">
                      <span className="text-[#555b6e] dark:text-[#9aa2b8]">Elastic:</span>
                      <span className="font-bold text-[#111319] dark:text-white">
                        {formatINRSmart(tier.elasticComputeMonthly)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#555b6e] dark:text-[#9aa2b8]">Reserved:</span>
                      <span className="font-bold text-[#111319] dark:text-white">
                        {formatINRSmart(tier.reservedComputeMonthly)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#7a8094] dark:text-[#7c849d]">
                      <span>Peak VMs:</span>
                      <span>{tier.peakInstances}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Elasticity simulator with predictive pre-warming toggle */}
      <section className="print-card rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#111319] dark:text-white">
              24-Hour Elasticity Simulator
            </h3>
            <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8]">
              <span className="font-mono-num">
                instances = ceil(req/s ÷ ({activeSim.capacityRps} × {estimate.systemParameters.targetUtilisation.toFixed(2)}))
              </span>{" "}
              (min {estimate.systemParameters.minInstances}). Toggle pre-warming to eliminate scale-up SLA breaches.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 no-print">
            {ELASTICITY_TABS.map((tab) => {
              const active = activeSimKey === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSimModelOverride(tab.key)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#111319] dark:bg-white text-white dark:text-[#111319] border-transparent"
                      : "bg-[#faf9f7] dark:bg-[#0f121b] text-[#555b6e] dark:text-[#9aa2b8] border-[#e6e5ef] dark:border-[#252a3b]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setPreWarm((v) => !v)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                preWarm
                  ? "bg-[#3ecf7c] text-[#111319] border-[#3ecf7c]"
                  : "bg-[#3ecf7c]/12 text-[#146c3a] dark:text-[#7ef0ad] border-[#3ecf7c]/40 hover:bg-[#3ecf7c]/20"
              }`}
              title="Launch instances 1 hour ahead of spikes so 0 SLA breaches occur"
            >
              {preWarm ? "✓ Pre-warmed (+1h early)" : "Pre-warm 1h early"}
            </button>
          </div>
        </div>

        <ElasticityChart simulation={activeSim} preWarm={preWarm} />

        {preWarm ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#3ecf7c]/40 bg-[#3ecf7c]/12 p-4 text-xs text-[#146c3a] dark:text-[#7ef0ad]">
            <span className="inline-flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Predictive Pre-Warming Active: {activeSim.slaBreachCount} SLA breach(es) reduced to 0!
            </span>
            <span className="font-mono-num font-bold">
              Extra cost: +{formatINRSmart(activeSim.preWarmExtraMonthlyCost)}/mo ({formatINRSmart(activeSim.preWarmedMonthlyCompute)}/mo total compute)
            </span>
          </div>
        ) : activeSim.slaBreachCount > 0 ? (
          <div className="rounded-2xl border border-[#ff6b35]/40 bg-[#ff6b35]/10 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#c94112] dark:text-[#ff9c75]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  {activeSim.slaBreachCount} SLA Breach Hour
                  {activeSim.slaBreachCount === 1 ? "" : "s"} ({activeSim.modelLabel})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreWarm(true)}
                className="no-print text-[11px] font-bold px-3 py-1 rounded-full bg-[#3ecf7c] text-[#111319] cursor-pointer"
              >
                Fix with 1h pre-warming (+{formatINRSmart(activeSim.preWarmExtraMonthlyCost)}/mo)
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeSim.slaBreaches.map((b) => (
                <div
                  key={b.hour}
                  className="rounded-xl bg-white dark:bg-[#141722] border border-[#ff6b35]/30 px-3 py-2 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between font-bold text-[#c94112] dark:text-[#ff9c75] font-mono-num">
                    <span>{b.label}</span>
                    <span>
                      {b.servingInstances}/{b.neededInstances} ready (-{b.shortfallInstances})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8]">
                    Demand <strong className="font-mono-num text-[#111319] dark:text-white">{b.rps} req/s</strong> vs safe cap{" "}
                    <strong className="font-mono-num text-[#111319] dark:text-white">{b.safeCapacityRps} req/s</strong> (util{" "}
                    <span className="font-mono-num font-bold text-[#e54815] dark:text-[#ff8f66]">
                      {formatPct(b.utilisationPct)}
                    </span>
                    )
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-[#3ecf7c]/40 bg-[#3ecf7c]/12 p-3.5 text-xs font-bold text-[#146c3a] dark:text-[#7ef0ad]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Zero SLA breaches across all 24 hours for {activeSim.modelLabel}.</span>
          </div>
        )}

        <details className="rounded-2xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] p-3.5">
          <summary className="text-xs font-bold text-[#111319] dark:text-white cursor-pointer select-none">
            Show full 24-hour simulation table ({activeSim.modelLabel})
          </summary>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-xs border-collapse font-mono-num">
              <thead>
                <tr className="border-b border-[#e6e5ef] dark:border-[#252a3b] text-left text-[#555b6e] dark:text-[#9aa2b8]">
                  <th className="py-1.5 pr-2">Hour</th>
                  <th className="py-1.5 px-2 text-right">req/s</th>
                  <th className="py-1.5 px-2 text-right">Needed</th>
                  <th className="py-1.5 px-2 text-right">Serving</th>
                  <th className="py-1.5 px-2 text-right">Pre-Warm</th>
                  <th className="py-1.5 px-2 text-right">Fixed Peak</th>
                  <th className="py-1.5 px-2 text-right">Util %</th>
                  <th className="py-1.5 pl-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeff6] dark:divide-[#202536]">
                {activeSim.hourly.map((h) => (
                  <tr
                    key={h.hour}
                    className={
                      !preWarm && h.isSlaBreach
                        ? "bg-[#ff6b35]/15 text-[#b5370b] dark:text-[#ffa07d] font-bold"
                        : "text-[#33384a] dark:text-[#c7cde0]"
                    }
                  >
                    <td className="py-1 pr-2">{h.label}</td>
                    <td className="py-1 px-2 text-right">{h.rps}</td>
                    <td className="py-1 px-2 text-right">{h.neededInstances}</td>
                    <td className="py-1 px-2 text-right">{preWarm ? h.preWarmedServingInstances : h.servingInstances}</td>
                    <td className="py-1 px-2 text-right">{h.preWarmedLaunchedInstances}</td>
                    <td className="py-1 px-2 text-right">{h.fixedPeakInstances}</td>
                    <td className="py-1 px-2 text-right">{formatPct(h.utilisationPct)}</td>
                    <td className="py-1 pl-2">
                      {!preWarm && h.isSlaBreach ? `SLA BREACH (-${h.shortfallInstances})` : "OK"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      {/* Bonuses: Mixed Plan (+ Optimality U-Curve) + Break-Even */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="print-card rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#111319] bg-[#3ecf7c] px-2.5 py-0.5 rounded-full mb-1.5">
              Bonus · Auto-Optimizer
            </span>
            <h3 className="text-base font-extrabold text-[#111319] dark:text-white">
              Optimal Mixed Plan (Reserved + On-Demand)
            </h3>
            <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8]">
              Evaluates every base count <span className="font-mono-num">r = 0..peak</span> for global minimum cost.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-[#3ecf7c]/15 border border-[#3ecf7c]/35 p-3">
              <div className="text-[11px] font-bold text-[#146c3a] dark:text-[#7ef0ad]">Reserved</div>
              <div className="text-lg font-extrabold font-mono-num text-[#111319] dark:text-white">
                {mixedPlan.reservedInstances} VM{mixedPlan.reservedInstances === 1 ? "" : "s"}
              </div>
              <div className="text-[10px] text-[#146c3a] dark:text-[#7ef0ad] font-mono-num">
                {formatINRSmart(mixedPlan.reservedMonthlyCost)}/mo
              </div>
            </div>
            <div className="rounded-2xl bg-[#ff6b35]/15 border border-[#ff6b35]/35 p-3">
              <div className="text-[11px] font-bold text-[#c94112] dark:text-[#ff9c75]">Burst</div>
              <div className="text-lg font-extrabold font-mono-num text-[#111319] dark:text-white">
                up to {mixedPlan.peakOnDemandInstances}
              </div>
              <div className="text-[10px] text-[#c94112] dark:text-[#ff9c75] font-mono-num">
                {formatINRSmart(mixedPlan.onDemandMonthlyCost)}/mo
              </div>
            </div>
            <div className="rounded-2xl bg-[#111319] dark:bg-white text-white dark:text-[#111319] p-3">
              <div className="text-[11px] font-bold opacity-75">Total</div>
              <div className="text-lg font-extrabold font-mono-num">
                {formatINRSmart(mixedPlan.totalMonthlyCost)}
              </div>
              <div className="text-[10px] opacity-75">{mixedPlan.vmLabel.replace("IaaS ", "")}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 font-bold text-[#1e9e56] dark:text-[#5fe396]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Saves <strong className="font-mono-num">{formatINRSmart(Math.max(0, mixedPlan.savingsVsOnDemand))}</strong>/mo vs On-Demand
            </span>
            <span className="text-[#555b6e] dark:text-[#9aa2b8]">
              &amp; <strong className="font-mono-num">{formatINRSmart(Math.max(0, mixedPlan.savingsVsReserved))}</strong>/mo vs Reserved
            </span>
          </div>

          <MixedPlanChart mixedPlan={mixedPlan} />
          <MixedPlanCurveChart mixedPlan={mixedPlan} />
        </section>

        <section className="print-card rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-white bg-[#ab68e8] px-2.5 py-0.5 rounded-full mb-1.5">
              Bonus · CapEx vs OpEx
            </span>
            <h3 className="text-base font-extrabold text-[#111319] dark:text-white">
              On-Premise Break-Even ({breakEven.horizonMonths} Months)
            </h3>
            <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8]">
              {breakEven.serversNeeded} server(s) × ₹2,40,000 upfront (
              <span className="font-mono-num">{formatINRSmart(breakEven.onPremUpfrontCapex)}</span>) +{" "}
              <span className="font-mono-num">{formatINRSmart(breakEven.onPremMonthlyOpex)}/mo</span> upkeep.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num">
            {[
              { label: "vs On-Demand", m: breakEven.breakEvenMonthVsOnDemandIaas },
              { label: "vs Reserved", m: breakEven.breakEvenMonthVsReservedIaas },
              { label: "vs PaaS", m: breakEven.breakEvenMonthVsPaaS },
              { label: "vs Mixed Plan", m: breakEven.breakEvenMonthVsMixed },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] p-2.5"
              >
                <div className="text-[10px] font-sans text-[#555b6e] dark:text-[#9aa2b8]">{item.label}</div>
                <div className="font-extrabold text-[#111319] dark:text-white mt-0.5">
                  {item.m !== null ? `Month ${item.m}` : `>${breakEven.horizonMonths} mo`}
                </div>
              </div>
            ))}
          </div>

          <BreakEvenChart breakEven={breakEven} />
        </section>
      </div>
    </div>
  );
}
