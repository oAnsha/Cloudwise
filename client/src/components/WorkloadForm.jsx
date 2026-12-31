import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, BookmarkPlus, CheckCircle2, Sparkles } from "lucide-react";
import { saveScenario } from "../lib/api.js";
import { TrafficCurveEditor } from "./TrafficCurveEditor.jsx";

const TEMPLATE_ACCENTS = [
  "bg-[#3b6cf7] text-white border-[#3b6cf7]",
  "bg-[#ff6b35] text-white border-[#ff6b35]",
  "bg-[#ab68e8] text-white border-[#ab68e8]",
  "bg-[#3ecf7c] text-[#111319] border-[#3ecf7c]",
  "bg-[#ffd13b] text-[#111319] border-[#ffd13b]",
];

function ToggleRow({ checked, onChange, title, description, accentColor = "#3ecf7c" }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#faf9f7] dark:bg-[#0f121b] border border-[#e6e5ef] dark:border-[#252a3b] hover:border-[#c9c8da] dark:hover:border-[#39415c] transition-colors text-left cursor-pointer"
      role="switch"
      aria-checked={checked}
    >
      <div className="leading-snug">
        <div className="text-xs font-bold text-[#111319] dark:text-white">{title}</div>
        <div className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">{description}</div>
      </div>
      <span
        className="cw-switch"
        data-checked={checked ? "true" : "false"}
        style={{ backgroundColor: checked ? accentColor : undefined }}
      >
        {!checked && <span className="absolute inset-0 rounded-full bg-[#d3d6e2] dark:bg-[#2c334a]" />}
        <span className="cw-switch-thumb relative z-10" />
      </span>
    </button>
  );
}

export function WorkloadForm({
  templates,
  workload,
  activeTemplateId,
  onChange,
  onSaved,
}) {
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState("");
  const [saveDescription, setSaveDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(null);

  function selectTemplate(tpl) {
    setSaveError(null);
    setSaveSuccess(null);
    onChange({ ...tpl.workload, trafficCurve: [...tpl.workload.trafficCurve] }, tpl.id);
  }

  function patch(key, value) {
    onChange({ ...workload, [key]: value }, null);
  }

  async function handleSaveScenario(e) {
    e.preventDefault();
    const title = saveTitle.trim() || workload.name || "Untitled Scenario";
    if (title.length < 2) {
      setSaveError("Please enter a scenario title (at least 2 characters).");
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const data = await saveScenario({
        title,
        description: saveDescription.trim(),
        templateId: activeTemplateId,
        workload: { ...workload, name: title },
      });
      setSaveSuccess(data.sharePath);
      setSaveOpen(false);
      setSaveDescription("");
      onSaved(data.sharePath, title);
    } catch (err) {
      setSaveError(err.message || "Could not save scenario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white dark:bg-[#141722] rounded-[1.75rem] border border-[#e6e5ef] dark:border-[#252a3b] shadow-[0_12px_35px_-20px_rgba(17,19,25,0.12)] dark:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.6)] p-5 space-y-5 transition-colors">
      <div>
        <h2 className="text-base font-extrabold tracking-tight text-[#111319] dark:text-white flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#3ecf7c]" />
          Workload Profile
        </h2>
        <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
          Live via Node.js Express (<code className="font-mono-num">POST /api/estimate</code>).
        </p>
      </div>

      {/* Playful colored template pills */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#555b6e] dark:text-[#9aa2b8]">
          <Sparkles className="h-3.5 w-3.5 text-[#ff6b35]" />
          <span>Quick Templates</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {templates.map((tpl, idx) => {
            const isActive = activeTemplateId === tpl.id;
            const activeCls = TEMPLATE_ACCENTS[idx % TEMPLATE_ACCENTS.length];
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => selectTemplate(tpl)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  isActive
                    ? `${activeCls} shadow-sm`
                    : "bg-[#faf9f7] dark:bg-[#0f121b] text-[#33384a] dark:text-[#c7cde0] border-[#e6e5ef] dark:border-[#252a3b] hover:border-[#111319] dark:hover:border-white/50"
                }`}
                title={tpl.tagline}
              >
                {tpl.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 block">
          <span className="text-xs font-bold text-[#111319] dark:text-[#e2e6f3]">Workload Name</span>
          <input
            type="text"
            value={workload.name ?? ""}
            onChange={(e) => patch("name", e.target.value)}
            placeholder="e.g. ABES Attendance Portal"
            className="mt-1 w-full rounded-2xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] px-3.5 py-2 text-sm text-[#111319] dark:text-white focus:bg-white dark:focus:bg-[#1a1e2e] focus:outline-none focus:ring-2 focus:ring-[#3b6cf7]"
          />
        </label>

        <label className="block">
          <span className="text-xs font-bold text-[#111319] dark:text-[#e2e6f3]">Active Users</span>
          <input
            type="number"
            min={1}
            max={10000000}
            value={workload.users}
            onChange={(e) => patch("users", Math.max(1, Number(e.target.value) || 1))}
            className="mt-1 w-full rounded-2xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] px-3.5 py-2 text-sm font-mono-num font-bold text-[#111319] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3b6cf7]"
          />
          <span className="text-[10px] text-[#7a8094] dark:text-[#7c849d]">SaaS: ₹150/user/mo</span>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-[#111319] dark:text-[#e2e6f3]">IaaS VM Size</span>
          <select
            value={workload.preferredVmSize ?? "auto"}
            onChange={(e) => patch("preferredVmSize", e.target.value)}
            className="mt-1 w-full rounded-2xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] px-3 py-2 text-sm font-semibold text-[#111319] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3b6cf7]"
          >
            <option value="auto">Auto (Cheapest)</option>
            <option value="small">Small (₹4/hr · 100)</option>
            <option value="medium">Medium (₹8/hr · 200)</option>
            <option value="large">Large (₹16/hr · 400)</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-[#111319] dark:text-[#e2e6f3]">Storage (GB)</span>
          <input
            type="number"
            min={0}
            max={10000000}
            value={workload.storageGb}
            onChange={(e) => patch("storageGb", Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded-2xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] px-3.5 py-2 text-sm font-mono-num font-bold text-[#111319] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ab68e8]"
          />
          <span className="text-[10px] text-[#7a8094] dark:text-[#7c849d]">₹2 / GB-month</span>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-[#111319] dark:text-[#e2e6f3]">Data-Out (GB/mo)</span>
          <input
            type="number"
            min={0}
            max={10000000}
            value={workload.dataOutGb}
            onChange={(e) => patch("dataOutGb", Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded-2xl border border-[#e6e5ef] dark:border-[#252a3b] bg-[#faf9f7] dark:bg-[#0f121b] px-3.5 py-2 text-sm font-mono-num font-bold text-[#111319] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ff6b35]"
          />
          <span className="text-[10px] text-[#7a8094] dark:text-[#7c849d]">₹5 / GB egress</span>
        </label>
      </div>

      <div className="space-y-2 pt-2 border-t border-[#e6e5ef] dark:border-[#252a3b]">
        <ToggleRow
          checked={workload.needsOsControl}
          onChange={(v) => patch("needsOsControl", v)}
          title="OS-level control needed"
          description="Root SSH, custom kernel or packages (→ IaaS)"
          accentColor="#3b6cf7"
        />
        <ToggleRow
          checked={workload.dataOnCampus}
          onChange={(v) => patch("dataOnCampus", v)}
          title="Data must stay on campus"
          description="Residency compliance (→ Private / Hybrid)"
          accentColor="#3ecf7c"
        />
        <ToggleRow
          checked={Boolean(workload.sharedConsortium)}
          onChange={(v) => patch("sharedConsortium", v)}
          title="Shared with partner colleges"
          description="Academic consortium (→ Community cloud)"
          accentColor="#ab68e8"
        />
      </div>

      <div className="pt-2 border-t border-[#e6e5ef] dark:border-[#252a3b]">
        <TrafficCurveEditor
          curve={workload.trafficCurve}
          onChange={(next) => patch("trafficCurve", next)}
        />
      </div>

      <div className="pt-3 border-t border-[#e6e5ef] dark:border-[#252a3b] space-y-2.5 no-print">
        {!saveOpen ? (
          <button
            type="button"
            onClick={() => {
              setSaveTitle(workload.name || "");
              setSaveError(null);
              setSaveOpen(true);
            }}
            className="cw-pill-btn w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#111319] dark:bg-white text-white dark:text-[#111319] text-sm font-bold shadow-sm cursor-pointer"
          >
            <BookmarkPlus className="h-4 w-4 text-[#ff6b35]" />
            Save Scenario to Neon DB
          </button>
        ) : (
          <form
            onSubmit={handleSaveScenario}
            className="p-3.5 rounded-2xl bg-[#faf9f7] dark:bg-[#0f121b] border border-[#e6e5ef] dark:border-[#252a3b] space-y-2.5"
          >
            <div className="text-xs font-bold text-[#111319] dark:text-white">Save Shareable Scenario</div>
            <input
              type="text"
              required
              value={saveTitle}
              onChange={(e) => setSaveTitle(e.target.value)}
              placeholder="Scenario title"
              className="w-full rounded-xl border border-[#d6d5e3] dark:border-[#2d3348] bg-white dark:bg-[#141722] px-3 py-1.5 text-sm text-[#111319] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3b6cf7]"
            />
            <textarea
              value={saveDescription}
              onChange={(e) => setSaveDescription(e.target.value)}
              placeholder="Optional notes"
              rows={2}
              className="w-full rounded-xl border border-[#d6d5e3] dark:border-[#2d3348] bg-white dark:bg-[#141722] px-3 py-1.5 text-xs text-[#111319] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3b6cf7]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold rounded-full text-[#555b6e] dark:text-[#9aa2b8] hover:bg-black/5 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 text-xs font-bold rounded-full bg-[#3ecf7c] hover:bg-[#33bc6d] text-[#111319] disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save & Get Link"}
              </button>
            </div>
          </form>
        )}

        {saveError && (
          <div className="flex items-start gap-2 p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#3ecf7c]/15 border border-[#3ecf7c]/40 text-xs text-[#146c3a] dark:text-[#7ef0ad]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Saved!
            </span>
            <Link to={saveSuccess} className="font-mono-num font-bold underline">
              Open {saveSuccess}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
