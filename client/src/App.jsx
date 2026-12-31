import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { apiUrl, getConfig } from "./lib/api.js";
import { Navbar } from "./components/Navbar.jsx";
import { AdvisorPage } from "./pages/AdvisorPage.jsx";
import { ScenariosPage } from "./pages/ScenariosPage.jsx";
import { ScenarioDetailPage } from "./pages/ScenarioDetailPage.jsx";
import { ComparePage } from "./pages/ComparePage.jsx";
import { HowWeDecidePage } from "./pages/HowWeDecidePage.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

export default function App() {
  const [config, setConfig] = useState(null);
  const [apiError, setApiError] = useState(null);

  useEffect(() => {
    let active = true;
    getConfig()
      .then((data) => {
        if (active) {
          setConfig(data);
          setApiError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setApiError(err.message || "Could not connect to CloudWise API.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col cw-aura-bg text-[#111319] dark:text-[#f4f5f9] transition-colors">
      <ScrollToTop />
      <Navbar config={config} />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Routes>
          <Route path="/" element={<AdvisorPage config={config} apiError={apiError} />} />
          <Route path="/scenarios" element={<ScenariosPage />} />
          <Route path="/scenario/:id" element={<ScenarioDetailPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/how-we-decide" element={<HowWeDecidePage config={config} apiError={apiError} />} />
        </Routes>
      </main>

      <footer className="border-t border-[#e6e5ef] dark:border-[#252a3b] bg-white/75 dark:bg-[#0c0e14]/75 backdrop-blur no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#555b6e] dark:text-[#9aa2b8]">
          <span>
            <strong className="font-extrabold text-[#111319] dark:text-white">
              cloudwise<span className="text-[#ff6b35]">.</span>
            </strong>{" "}
            · Cloud Hackathon 2026 (Problem 2 · 25VA302) · React (Vercel) + Node.js/Express (Render) + Neon Postgres
          </span>
          <div className="flex items-center gap-4">
            <a href={apiUrl("/health")} target="_blank" rel="noreferrer" className="hover:text-[#ff6b35] font-mono-num">
              GET /health
            </a>
            <a href={apiUrl("/api/estimate")} target="_blank" rel="noreferrer" className="hover:text-[#3b6cf7] font-mono-num">
              POST /api/estimate
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
