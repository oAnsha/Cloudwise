import { useState } from "react";
import { Braces, Check, Copy, FileDown, Loader2 } from "lucide-react";

export function ScenarioActions({ estimate, title, description, shareUrl }) {
  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  async function handleCopyShare() {
    const url = shareUrl || window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy shareable URL:", url);
    }
  }

  async function handleExportPdf() {
    setExportingPdf(true);
    try {
      // Lazy-load jsPDF only when exporting so initial page stays lean
      const { exportScenarioPdf } = await import("../lib/pdf.js");
      exportScenarioPdf(estimate, { title, description, shareUrl });
    } finally {
      setExportingPdf(false);
    }
  }

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(estimate, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (title || estimate.workload.name || "scenario")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `cloudwise-${slug || "estimate"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 no-print">
      {shareUrl && (
        <button
          type="button"
          onClick={handleCopyShare}
          className="cw-pill-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#e6e5ef] dark:border-[#2a3045] bg-white dark:bg-[#1a1e2e] text-xs font-bold text-[#111319] dark:text-[#f4f5f9] cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#3ecf7c]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Link
            </>
          )}
        </button>
      )}

      <button
        type="button"
        disabled={exportingPdf}
        onClick={handleExportPdf}
        className="cw-pill-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3b6cf7] hover:bg-[#2c5ae0] disabled:opacity-60 text-xs font-bold text-white shadow-sm cursor-pointer"
      >
        {exportingPdf ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <FileDown className="h-3.5 w-3.5" />
        )}
        {exportingPdf ? "Generating…" : "Export PDF"}
      </button>

      <button
        type="button"
        onClick={handleDownloadJson}
        className="cw-pill-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#e6e5ef] dark:border-[#2a3045] bg-white dark:bg-[#1a1e2e] text-xs font-bold text-[#111319] dark:text-[#f4f5f9] cursor-pointer"
      >
        <Braces className="h-3.5 w-3.5 text-[#ab68e8]" />
        JSON
      </button>
    </div>
  );
}
