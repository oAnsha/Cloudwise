import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Calendar, Link2, Loader2, PencilLine } from "lucide-react";
import { getScenario } from "../lib/api.js";
import { formatDateShort } from "../lib/format.js";
import { ResultsDashboard } from "../components/ResultsDashboard.jsx";

export function ScenarioDetailPage() {
  const { id } = useParams();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getScenario(id)
      .then((data) => setScenario(data.scenario))
      .catch((err) => setError(err.message || "Scenario not found."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-lg mx-auto rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-10 text-center space-y-2">
        <Loader2 className="h-6 w-6 mx-auto text-[#3b6cf7] animate-spin" />
        <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8]">Loading scenario {id} from Neon Postgres…</p>
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="max-w-xl mx-auto rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#ffd13b]/60 p-8 text-center space-y-3">
        <AlertCircle className="h-8 w-8 mx-auto text-[#ff6b35]" />
        <h1 className="text-lg font-extrabold text-[#111319] dark:text-white">Unable to Load Scenario</h1>
        <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8]">{error || "Scenario does not exist."}</p>
        <Link
          to="/scenarios"
          className="inline-block px-5 py-2 rounded-full bg-[#111319] dark:bg-white text-white dark:text-[#111319] text-sm font-bold"
        >
          Back to Scenarios
        </Link>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/scenario/${scenario.id}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <Link
          to="/scenarios"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#555b6e] dark:text-[#9aa2b8] hover:text-[#111319] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Saved Scenarios
        </Link>

        <div className="flex items-center gap-2 text-xs text-[#555b6e] dark:text-[#9aa2b8]">
          <span className="inline-flex items-center gap-1 font-mono-num px-3 py-1 rounded-full bg-black/5 dark:bg-white/10 text-[#111319] dark:text-white">
            <Link2 className="h-3 w-3 text-[#3ecf7c]" />
            /scenario/{scenario.id}
          </span>
          <Link
            to={`/?from=${scenario.id}`}
            state={{ workload: scenario.workload }}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#3b6cf7]/12 text-[#2552d4] dark:text-[#86a9ff] font-bold hover:bg-[#3b6cf7]/20"
          >
            <PencilLine className="h-3 w-3" />
            Edit in Advisor
          </Link>
          <Link to={`/compare?a=${scenario.id}`} className="font-bold text-[#3b6cf7] hover:underline">
            Compare →
          </Link>
        </div>
      </div>

      <div className="rounded-[1.75rem] bg-white dark:bg-[#141722] border border-[#e6e5ef] dark:border-[#252a3b] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111319] dark:text-white">
            {scenario.title}<span className="text-[#ff6b35]">.</span>
          </h1>
          {scenario.description && (
            <p className="text-sm text-[#555b6e] dark:text-[#9aa2b8] mt-1">{scenario.description}</p>
          )}
        </div>
        <div className="text-xs text-[#555b6e] dark:text-[#9aa2b8] inline-flex items-center gap-1.5 shrink-0 font-mono-num">
          <Calendar className="h-3.5 w-3.5 text-[#ab68e8]" />
          {formatDateShort(scenario.createdAt)}
        </div>
      </div>

      <ResultsDashboard
        estimate={scenario.estimate}
        title={scenario.title}
        description={scenario.description}
        shareUrl={shareUrl}
      />
    </div>
  );
}
