import { useState } from "react";
import { formatHour } from "../lib/format.js";

export function TrafficCurveEditor({ curve, onChange }) {
  const [showRawInput, setShowRawInput] = useState(false);
  const [rawText, setRawText] = useState("");
  const [rawError, setRawError] = useState(null);

  const maxVal = Math.max(10, ...curve);

  function updateHour(index, valueStr) {
    const num = Math.max(0, Math.min(100000, Number(valueStr) || 0));
    const next = [...curve];
    next[index] = num;
    onChange(next);
  }

  function applyScale(factor) {
    onChange(curve.map((v) => Math.max(0, Math.round(v * factor))));
  }

  function applyRawCsv() {
    const parts = rawText
      .split(/[\s,;]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length !== 24) {
      setRawError(`Expected 24 numbers, got ${parts.length}.`);
      return;
    }
    const nums = parts.map((p) => Number(p));
    if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 100000)) {
      setRawError("All 24 values must be valid numbers between 0 and 100,000.");
      return;
    }
    setRawError(null);
    onChange(nums);
    setShowRawInput(false);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#555b6e] dark:text-[#9aa2b8]">
            24-Hour Traffic Curve (req/s)
          </h3>
          <p className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] font-mono-num">
            Peak {Math.max(...curve)} · Avg {Math.round(curve.reduce((a, b) => a + b, 0) / 24)} req/s
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyScale(0.75)}
            className="px-2.5 py-1 text-[11px] font-bold rounded-full border border-[#e6e5ef] dark:border-[#2a3045] bg-[#faf9f7] dark:bg-[#1c2030] hover:border-[#3b6cf7] text-[#111319] dark:text-[#e2e6f3] cursor-pointer"
          >
            ×0.75
          </button>
          <button
            type="button"
            onClick={() => applyScale(1.5)}
            className="px-2.5 py-1 text-[11px] font-bold rounded-full border border-[#e6e5ef] dark:border-[#2a3045] bg-[#faf9f7] dark:bg-[#1c2030] hover:border-[#ff6b35] text-[#111319] dark:text-[#e2e6f3] cursor-pointer"
          >
            ×1.5
          </button>
          <button
            type="button"
            onClick={() => {
              setRawText(curve.join(", "));
              setRawError(null);
              setShowRawInput((v) => !v);
            }}
            className="px-2.5 py-1 text-[11px] font-bold rounded-full border border-[#3b6cf7]/30 bg-[#3b6cf7]/10 text-[#2552d4] dark:text-[#7fa3ff] cursor-pointer"
          >
            {showRawInput ? "Hide CSV" : "Paste 24"}
          </button>
        </div>
      </div>

      {/* Playful multi-hue Bauhaus bar preview */}
      <div className="h-20 flex items-end gap-[3px] px-2.5 pt-2.5 pb-1.5 rounded-2xl bg-[#faf9f7] dark:bg-[#0f121b] border border-[#e6e5ef] dark:border-[#252a3b]">
        {curve.map((val, idx) => {
          const pct = Math.max(5, Math.round((val / maxVal) * 100));
          const isPeak = val === maxVal && val > 0;
          const barColor = isPeak
            ? "bg-[#ff6b35]"
            : val >= maxVal * 0.7
            ? "bg-[#ab68e8]"
            : val >= maxVal * 0.4
            ? "bg-[#3b6cf7]"
            : "bg-[#3ecf7c]/80";
          return (
            <div
              key={idx}
              className="flex-1 flex flex-col items-center justify-end h-full group"
              title={`${formatHour(idx)}: ${val} req/s`}
            >
              <div
                className={`w-full rounded-full transition-all duration-150 ${barColor}`}
                style={{ height: `${pct}%` }}
              />
            </div>
          );
        })}
      </div>

      {showRawInput ? (
        <div className="space-y-2 p-3 rounded-2xl bg-[#faf9f7] dark:bg-[#0f121b] border border-[#e6e5ef] dark:border-[#252a3b]">
          <label className="block text-[11px] font-medium text-[#555b6e] dark:text-[#9aa2b8]">
            Paste 24 comma- or space-separated req/s values (hours 00–23):
          </label>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-[#d6d5e3] dark:border-[#2d3348] bg-white dark:bg-[#141722] px-2.5 py-1.5 text-xs font-mono-num text-[#111319] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3b6cf7]"
          />
          {rawError && <p className="text-[11px] text-red-600 dark:text-red-400">{rawError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRawInput(false)}
              className="px-3 py-1 text-xs rounded-full text-[#555b6e] dark:text-[#9aa2b8] hover:bg-black/5 dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyRawCsv}
              className="px-3.5 py-1 text-xs font-bold rounded-full bg-[#111319] dark:bg-white text-white dark:text-[#111319]"
            >
              Apply Values
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
          {curve.map((val, idx) => (
            <label
              key={idx}
              className="flex flex-col gap-0.5 rounded-xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] px-2 py-1 focus-within:border-[#3b6cf7] focus-within:ring-1 focus-within:ring-[#3b6cf7]"
            >
              <span className="text-[10px] font-mono-num text-[#7a8094] dark:text-[#7c849d]">
                {String(idx).padStart(2, "0")}h
              </span>
              <input
                type="number"
                min={0}
                max={100000}
                value={val}
                onChange={(e) => updateHour(idx, e.target.value)}
                className="w-full text-xs font-bold font-mono-num text-[#111319] dark:text-white bg-transparent focus:outline-none"
                aria-label={`Traffic at ${formatHour(idx)} in requests per second`}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
