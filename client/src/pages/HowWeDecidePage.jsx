import { AlertCircle, Loader2 } from "lucide-react";
import { formatINR } from "../lib/format.js";

const SERVICE_RULES = [
  {
    id: "S1",
    condition: "needsOsControl == true",
    outcome: "IaaS",
    rationale: "Root SSH, custom kernels, or OS packages require direct virtual machine access.",
  },
  {
    id: "S2",
    condition: "!needsOsControl && !dataOnCampus && SaaS <= min(On-Demand IaaS, Reserved IaaS, PaaS)",
    outcome: "SaaS",
    rationale: "When OS control and campus residency aren't required and per-user SaaS is lowest cost, SaaS eliminates ops overhead.",
  },
  {
    id: "S3",
    condition: "!needsOsControl && (PaaS <= 115% of elastic IaaS || peak/avg >= 1.8x)",
    outcome: "PaaS",
    rationale: "Spiky workloads and near-parity costs favor PaaS scaling in 150 req/s increments with managed patching.",
  },
  {
    id: "S4",
    condition: "Fallback (steady load, IaaS beats PaaS by >15%)",
    outcome: "IaaS",
    rationale: "Predictable high throughput is cheapest on right-sized elastic/reserved VMs or the Mixed Plan.",
  },
];

const DEPLOYMENT_RULES = [
  {
    id: "D1",
    condition: "dataOnCampus == true && peak/avg >= 2.0x",
    outcome: "Hybrid",
    rationale: "Sensitive records stay on campus private servers while extreme peaks burst to public cloud.",
  },
  {
    id: "D2",
    condition: "dataOnCampus == true && peak/avg < 2.0x",
    outcome: "Private",
    rationale: "Data residency with predictable load stays fully inside campus private infrastructure.",
  },
  {
    id: "D3",
    condition: "!dataOnCampus && sharedConsortium == true",
    outcome: "Community",
    rationale: "Workloads shared across partner colleges align with Community cloud governance.",
  },
  {
    id: "D4",
    condition: "Fallback (default)",
    outcome: "Public",
    rationale: "₹0 upfront CapEx and instant pay-as-you-go elasticity on public cloud.",
  },
];

export function HowWeDecidePage({ config, apiError }) {
  if (apiError && !config) {
    return (
      <div className="max-w-xl mx-auto rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#ff6b35]/40 p-8 text-center space-y-2">
        <AlertCircle className="h-7 w-7 mx-auto text-[#ff6b35]" />
        <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8]">{apiError}</p>
      </div>
    );
  }
  if (!config) {
    return (
      <div className="max-w-lg mx-auto rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-8 text-center">
        <Loader2 className="h-6 w-6 mx-auto text-[#3b6cf7] animate-spin" />
      </div>
    );
  }

  const { system, rates, iaasSizes } = config;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111319] dark:text-white">
          How We Decide<span className="text-[#3ecf7c]">.</span>
        </h1>
        <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8] mt-1">
          Loaded live from <code className="font-mono-num text-xs bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded">GET /api/config</code>{" "}
          (single source of truth: <code className="font-mono-num text-xs bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded">server/src/config/cloudwise.js</code>).
        </p>
      </div>

      <section className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#111319] dark:text-white">1. System Parameters</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="rounded-2xl bg-[#3b6cf7]/10 border border-[#3b6cf7]/25 p-3.5">
            <div className="text-xs font-bold text-[#2552d4] dark:text-[#86a9ff]">Target Util</div>
            <div className="text-xl font-extrabold font-mono-num text-[#111319] dark:text-white">{Math.round(system.targetUtilisation * 100)}%</div>
          </div>
          <div className="rounded-2xl bg-[#3ecf7c]/12 border border-[#3ecf7c]/30 p-3.5">
            <div className="text-xs font-bold text-[#146c3a] dark:text-[#7ef0ad]">Min Instances</div>
            <div className="text-xl font-extrabold font-mono-num text-[#111319] dark:text-white">{system.minInstances} / hr</div>
          </div>
          <div className="rounded-2xl bg-[#ff6b35]/12 border border-[#ff6b35]/30 p-3.5">
            <div className="text-xs font-bold text-[#c94112] dark:text-[#ff9c75]">Scale-Up Delay</div>
            <div className="text-xl font-extrabold font-mono-num text-[#111319] dark:text-white">{system.scaleUpDelayHours} hr</div>
          </div>
          <div className="rounded-2xl bg-[#ab68e8]/12 border border-[#ab68e8]/30 p-3.5">
            <div className="text-xs font-bold text-[#7c35bf] dark:text-[#d5a8ff]">Billing Month</div>
            <div className="text-xl font-extrabold font-mono-num text-[#111319] dark:text-white">{system.daysPerMonth}d ({system.hoursPerMonth}h)</div>
          </div>
        </div>
        <div className="rounded-2xl bg-[#111319] dark:bg-[#0f121b] text-[#ffd13b] p-4 text-xs font-mono-num">
          instancesNeeded(hour) = max({system.minInstances}, ceil(reqPerSec ÷ (instanceCapacity × {system.targetUtilisation.toFixed(2)})))
        </div>
      </section>

      <section className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-extrabold text-[#111319] dark:text-white">2. Service Model Rules (Priority Order)</h2>
        <div className="divide-y divide-[#efeff6] dark:divide-[#202536]">
          {SERVICE_RULES.map((r) => (
            <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="flex items-center gap-2 shrink-0 sm:w-28">
                <span className="font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#111319] dark:bg-white text-white dark:text-[#111319]">{r.id}</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#3b6cf7]/12 text-[#2552d4] dark:text-[#86a9ff]">{r.outcome}</span>
              </div>
              <div className="space-y-1">
                <div className="font-mono-num text-xs font-bold text-[#111319] dark:text-white">IF {r.condition}</div>
                <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8]">{r.rationale}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-extrabold text-[#111319] dark:text-white">3. Deployment Model Rules (Priority Order)</h2>
        <div className="divide-y divide-[#efeff6] dark:divide-[#202536]">
          {DEPLOYMENT_RULES.map((r) => (
            <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="flex items-center gap-2 shrink-0 sm:w-32">
                <span className="font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#111319] dark:bg-white text-white dark:text-[#111319]">{r.id}</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#3ecf7c]/18 text-[#146c3a] dark:text-[#7ef0ad]">{r.outcome}</span>
              </div>
              <div className="space-y-1">
                <div className="font-mono-num text-xs font-bold text-[#111319] dark:text-white">IF {r.condition}</div>
                <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8]">{r.rationale}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-extrabold text-[#111319] dark:text-white">4. ABES Cloud Rate Card (Simulated)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#e6e5ef] dark:border-[#252a3b] text-left text-xs uppercase tracking-wider text-[#555b6e] dark:text-[#9aa2b8]">
                <th className="py-2 pr-3">Option</th>
                <th className="py-2 px-3">Price</th>
                <th className="py-2 pl-3">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff6] dark:divide-[#202536] text-xs sm:text-sm">
              {iaasSizes.map((vm) => (
                <tr key={vm.key}>
                  <td className="py-2.5 pr-3 font-bold">{vm.label} ({vm.specs})</td>
                  <td className="py-2.5 px-3 font-mono-num">₹{vm.pricePerHour} / hour</td>
                  <td className="py-2.5 pl-3 font-mono-num">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-3 font-bold">Reserved IaaS (any size)</td>
                <td className="py-2.5 px-3 font-mono-num">{Math.round(rates.reservedDiscount * 100)}% off, all {system.hoursPerMonth} hrs/month</td>
                <td className="py-2.5 pl-3">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-bold">{rates.paas.label}</td>
                <td className="py-2.5 px-3 font-mono-num">₹{rates.paas.pricePerHour} / hour (scales 1 at a time)</td>
                <td className="py-2.5 pl-3 font-mono-num">{rates.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-bold">{rates.saas.label}</td>
                <td className="py-2.5 px-3 font-mono-num">₹{rates.saas.pricePerUserPerMonth} / user / month</td>
                <td className="py-2.5 pl-3">Unlimited</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-bold">{rates.onPremise.label}</td>
                <td className="py-2.5 px-3 font-mono-num">
                  {formatINR(rates.onPremise.oneTimeCost)} over {rates.onPremise.amortizationMonths} mo + {formatINR(rates.onPremise.monthlyPowerUpkeep)}/mo upkeep
                </td>
                <td className="py-2.5 pl-3 font-mono-num">{rates.onPremise.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-bold">Storage</td>
                <td className="py-2.5 px-3 font-mono-num">₹{rates.storagePerGbMonth} / GB-month</td>
                <td className="py-2.5 pl-3">—</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-bold">Data transfer out</td>
                <td className="py-2.5 px-3 font-mono-num">₹{rates.dataTransferOutPerGb} / GB</td>
                <td className="py-2.5 pl-3">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
