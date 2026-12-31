import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  ComposedChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import { formatINR } from "../lib/format.js";
import { useTheme } from "./ThemeContext.jsx";

function compactINR(value) {
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
  return `₹${Math.round(value)}`;
}

function useChartTheme() {
  const { isDark } = useTheme();
  return {
    grid: isDark ? "#262c40" : "#e6e5ef",
    tick: isDark ? "#9aa2b8" : "#555b6e",
    axis: isDark ? "#333a54" : "#cfd0de",
    ink: isDark ? "#f4f5f9" : "#111319",
    tooltipStyle: {
      borderRadius: 16,
      border: `1px solid ${isDark ? "#2f364f" : "#e6e5ef"}`,
      backgroundColor: isDark ? "#141722" : "#ffffff",
      color: isDark ? "#f4f5f9" : "#111319",
      fontSize: 12,
      boxShadow: isDark
        ? "0 12px 32px rgba(0,0,0,0.55)"
        : "0 10px 28px rgba(17,19,25,0.10)",
    },
  };
}

export function MonthlyCostStackedChart({ costTable }) {
  const t = useChartTheme();
  const data = costTable.map((item) => ({
    name: item.label
      .replace(" (Bonus)", "*")
      .replace(" Subscription", "")
      .replace(" App Instance", "")
      .replace(" Server", ""),
    Compute: Math.round(item.computeCost),
    Storage: Math.round(item.storageCost),
    Transfer: Math.round(item.transferCost),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 6, bottom: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: t.tick }}
            tickLine={false}
            axisLine={{ stroke: t.axis }}
            interval={0}
            angle={-12}
            textAnchor="end"
            height={46}
          />
          <YAxis tickFormatter={compactINR} tick={{ fontSize: 11, fill: t.tick }} tickLine={false} axisLine={false} width={58} />
          <Tooltip formatter={(value, name) => [formatINR(value), name]} contentStyle={t.tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 4, color: t.tick }} />
          <Bar dataKey="Compute" stackId="a" fill="#3b6cf7" />
          <Bar dataKey="Storage" stackId="a" fill="#ab68e8" />
          <Bar dataKey="Transfer" stackId="a" fill="#ff6b35" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ElasticityChart({ simulation, preWarm = false }) {
  const t = useChartTheme();
  const breachHours = preWarm ? [] : simulation.slaBreaches.map((b) => b.label);

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={simulation.hourly} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: t.tick }} tickLine={false} interval={1} />
          <YAxis
            yAxisId="instances"
            allowDecimals={false}
            tick={{ fontSize: 11, fill: t.tick }}
            tickLine={false}
            axisLine={false}
            label={{ value: "Instances", angle: -90, position: "insideLeft", style: { fontSize: 11, fill: t.tick } }}
          />
          <YAxis
            yAxisId="rps"
            orientation="right"
            tick={{ fontSize: 11, fill: t.tick }}
            tickLine={false}
            axisLine={false}
            label={{ value: "req/s", angle: 90, position: "insideRight", style: { fontSize: 11, fill: t.tick } }}
          />
          <Tooltip contentStyle={t.tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          {breachHours.map((lbl) => (
            <ReferenceLine key={lbl} x={lbl} yAxisId="instances" stroke="#ff4d4d" strokeOpacity={0.28} strokeWidth={7} />
          ))}
          <Area yAxisId="rps" type="monotone" dataKey="rps" name="Traffic (req/s)" fill="#ab68e8" stroke="#ab68e8" strokeWidth={1.5} fillOpacity={0.18} />
          <Line yAxisId="instances" type="stepAfter" dataKey="fixedPeakInstances" name="Fixed Peak Provisioning" stroke="#ffd13b" strokeDasharray="6 4" strokeWidth={2.2} dot={false} />
          <Line yAxisId="instances" type="stepAfter" dataKey="neededInstances" name="Instances Needed" stroke="#3b6cf7" strokeWidth={2.6} dot={{ r: 2.5 }} />
          {preWarm ? (
            <Line
              yAxisId="instances"
              type="stepAfter"
              dataKey="preWarmedLaunchedInstances"
              name="Pre-Warmed Launched (1h early)"
              stroke="#3ecf7c"
              strokeWidth={2.4}
              dot={{ r: 2.5 }}
            />
          ) : (
            <Line
              yAxisId="instances"
              type="stepAfter"
              dataKey="servingInstances"
              name="Serving (w/ 1h delay)"
              stroke="#ff6b35"
              strokeWidth={2.2}
              dot={(props) => {
                const { cx, cy, payload } = props;
                if (!payload?.isSlaBreach || typeof cx !== "number" || typeof cy !== "number") {
                  return <g key={`empty-${payload?.hour}`} />;
                }
                return <circle key={`breach-${payload.hour}`} cx={cx} cy={cy} r={5.5} fill="#ff3b30" stroke="#ffffff" strokeWidth={2} />;
              }}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MixedPlanChart({ mixedPlan }) {
  const t = useChartTheme();
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={mixedPlan.hourly} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: t.tick }} interval={1} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: t.tick }} axisLine={false} />
          <Tooltip contentStyle={t.tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />
          <Bar dataKey="reservedUsed" name="Reserved Base (40% off)" stackId="mix" fill="#3ecf7c" />
          <Bar dataKey="onDemandUsed" name="On-Demand Burst" stackId="mix" fill="#ff6b35" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Plots the U-shaped monthly compute cost across every reserved base count r = 0..peak */
export function MixedPlanCurveChart({ mixedPlan }) {
  const t = useChartTheme();
  if (!mixedPlan.candidates || mixedPlan.candidates.length < 2) return null;
  const best = mixedPlan.candidates.find((c) => c.reservedInstances === mixedPlan.reservedInstances);

  return (
    <div className="space-y-1.5 pt-2 border-t border-[#e6e5ef] dark:border-[#252a3b]">
      <div className="flex items-center justify-between text-[11px] font-bold text-[#555b6e] dark:text-[#9aa2b8]">
        <span>Optimality Curve (compute cost vs reserved count r)</span>
        <span className="font-mono-num text-[#146c3a] dark:text-[#7ef0ad]">
          r* = {mixedPlan.reservedInstances} VM{mixedPlan.reservedInstances === 1 ? "" : "s"}
        </span>
      </div>
      <div className="h-40 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={mixedPlan.candidates} margin={{ top: 10, right: 16, left: 6, bottom: 2 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
            <XAxis dataKey="reservedInstances" tickFormatter={(v) => `r=${v}`} tick={{ fontSize: 10, fill: t.tick }} />
            <YAxis tickFormatter={compactINR} tick={{ fontSize: 10, fill: t.tick }} axisLine={false} width={54} />
            <Tooltip
              labelFormatter={(v) => `${v} Reserved VM(s)`}
              formatter={(value, name) => [formatINR(value), name]}
              contentStyle={t.tooltipStyle}
            />
            <Line type="monotone" dataKey="computeCost" name="Monthly Compute" stroke="#ab68e8" strokeWidth={2.4} dot={{ r: 3 }} />
            {best && (
              <ReferenceDot
                x={best.reservedInstances}
                y={best.computeCost}
                r={6.5}
                fill="#3ecf7c"
                stroke={t.ink}
                strokeWidth={2}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function BreakEvenChart({ breakEven }) {
  const t = useChartTheme();
  const seen = new Set();
  const data = breakEven.series
    .filter((p) => p.month % 2 === 0 || p.month === breakEven.breakEvenMonthVsCheapestCloud)
    .filter((p) => {
      if (seen.has(p.month)) return false;
      seen.add(p.month);
      return true;
    })
    .sort((a, b) => a.month - b.month);

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis dataKey="month" tickFormatter={(m) => `M${m}`} tick={{ fontSize: 11, fill: t.tick }} />
          <YAxis tickFormatter={compactINR} tick={{ fontSize: 11, fill: t.tick }} axisLine={false} width={64} />
          <Tooltip
            labelFormatter={(m) => `Month ${m}`}
            formatter={(value, name) => [formatINR(value), name]}
            contentStyle={t.tooltipStyle}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          {breakEven.breakEvenMonthVsCheapestCloud !== null && (
            <ReferenceLine
              x={breakEven.breakEvenMonthVsCheapestCloud}
              stroke={t.ink}
              strokeDasharray="4 4"
              label={{
                value: `Break-even M${breakEven.breakEvenMonthVsCheapestCloud}`,
                position: "top",
                fontSize: 11,
                fill: t.ink,
                fontWeight: 700,
              }}
            />
          )}
          <Line type="monotone" dataKey="onPremiseCumulative" name="On-Premise" stroke={t.ink} strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="onDemandIaasCumulative" name="On-Demand IaaS" stroke="#3b6cf7" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="reservedIaasCumulative" name="Reserved IaaS" stroke="#ffd13b" strokeDasharray="5 3" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="paasCumulative" name="PaaS" stroke="#ab68e8" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="mixedPlanCumulative" name="Mixed Plan" stroke="#3ecf7c" strokeWidth={2.4} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
