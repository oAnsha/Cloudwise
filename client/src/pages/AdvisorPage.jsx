import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { getScenario, postEstimate } from "../lib/api.js";
import { GeometricHero } from "../components/GeometricHero.jsx";
import { WorkloadForm } from "../components/WorkloadForm.jsx";
import { ResultsDashboard } from "../components/ResultsDashboard.jsx";

export function AdvisorPage({ config, apiError }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [workload, setWorkload] = useState(null);
  const [activeTemplateId, setActiveTemplateId] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState(null);
  const [lastSaved, setLastSaved] = useState(null);
  const reqIdRef = useRef(0);
  const calcRef = useRef(null);

  useEffect(() => {
    if (!config?.templates?.length || workload) return;
    const stateWorkload = location.state?.workload;
    const fromId = searchParams.get("from");

    if (stateWorkload?.trafficCurve?.length === 24) {
      setWorkload({ ...stateWorkload, trafficCurve: [...stateWorkload.trafficCurve] });
      setActiveTemplateId(null);
      setTimeout(() => calcRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      return;
    }

    if (fromId) {
      getScenario(fromId)
        .then((d) => {
          const w = d.scenario.workload;
          setWorkload({ ...w, trafficCurve: [...w.trafficCurve] });
          setActiveTemplateId(null);
          setTimeout(() => calcRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
        })
        .catch(() => {
          const first = config.templates[0];
          setWorkload({ ...first.workload, trafficCurve: [...first.workload.trafficCurve] });
          setActiveTemplateId(first.id);
        });
      return;
    }

    const first = config.templates[0];
    setWorkload({ ...first.workload, trafficCurve: [...first.workload.trafficCurve] });
    setActiveTemplateId(first.id);
  }, [config, workload, location.state, searchParams]);

  useEffect(() => {
    if (!workload) return;
    const myId = ++reqIdRef.current;
    const timer = setTimeout(() => {
      setEstimating(true);
      postEstimate(workload)
        .then((res) => {
          if (reqIdRef.current === myId) {
            setEstimate(res);
            setEstimateError(null);
          }
        })
        .catch((err) => {
          if (reqIdRef.current === myId) {
            setEstimateError(err.message || "Estimate failed.");
          }
        })
        .finally(() => {
          if (reqIdRef.current === myId) setEstimating(false);
        });
    }, 150);

    return () => clearTimeout(timer);
  }, [workload]);

  const scrollToCalculator = () => {
    calcRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-8">
      <GeometricHero onJumpToCalculator={scrollToCalculator} />

      <div ref={calcRef} className="scroll-mt-20 space-y-5">
        {apiError && !config ? (
          <div className="max-w-xl mx-auto rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#ff6b35]/40 p-8 text-center space-y-3">
            <AlertCircle className="h-8 w-8 mx-auto text-[#ff6b35]" />
            <h2 className="text-lg font-extrabold text-[#111319] dark:text-white">
              Cannot Reach Node.js API
            </h2>
            <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8]">
              {apiError}. Start the Express backend (<code className="font-mono-num">npm run dev:server</code>) or check{" "}
              <code className="font-mono-num">VITE_API_URL</code>. On Render Free, cold start takes ~1 minute.
            </p>
          </div>
        ) : !config || !workload ? (
          <div className="max-w-lg mx-auto rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-10 text-center space-y-3">
            <Loader2 className="h-7 w-7 mx-auto text-[#3b6cf7] animate-spin" />
            <h2 className="text-sm font-bold text-[#111319] dark:text-white">
              Connecting to CloudWise Node.js API…
            </h2>
            <p className="text-xs text-[#555b6e] dark:text-[#9aa2b8]">
              Loading system parameters &amp; rate card from <code className="font-mono-num">GET /api/config</code>.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111319] dark:text-white">
                  Interactive Advisor<span className="text-[#3ecf7c]">.</span>
                </h2>
                <p className="text-xs sm:text-sm text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
                  Tweak users, curve, or toggles — every change calls Express and saves cleanly to Neon Postgres.
                </p>
              </div>
              {lastSaved && (
                <Link
                  to={lastSaved.sharePath}
                  className="text-xs font-bold text-[#146c3a] dark:text-[#7ef0ad] bg-[#3ecf7c]/15 border border-[#3ecf7c]/40 px-3.5 py-1.5 rounded-full hover:bg-[#3ecf7c]/25"
                >
                  Open saved: {lastSaved.title} →
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] gap-6 items-start">
              <div className="lg:sticky lg:top-20">
                <WorkloadForm
                  templates={config.templates}
                  workload={workload}
                  activeTemplateId={activeTemplateId}
                  onChange={(next, tplId) => {
                    setWorkload(next);
                    setActiveTemplateId(tplId);
                  }}
                  onSaved={(sharePath, title) => setLastSaved({ sharePath, title })}
                />
              </div>

              <div className="min-w-0 space-y-3">
                {estimateError && (
                  <div className="flex items-start gap-2 rounded-2xl border border-[#ff6b35]/40 bg-[#ff6b35]/10 p-3 text-xs text-[#c94112] dark:text-[#ff9c75]">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{estimateError}</span>
                  </div>
                )}

                {estimate ? (
                  <ResultsDashboard estimate={estimate} title={workload.name} updating={estimating} />
                ) : (
                  <div className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-10 text-center text-sm text-[#555b6e] dark:text-[#9aa2b8]">
                    Computing estimate…
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
