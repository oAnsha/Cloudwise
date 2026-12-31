import { Link, useLocation } from "react-router-dom";
import { Calculator, FolderKanban, GitCompareArrows, Moon, Scale, Sun } from "lucide-react";
import { useTheme } from "./ThemeContext.jsx";

const NAV_ITEMS = [
  { to: "/", label: "Advisor", icon: Calculator },
  { to: "/scenarios", label: "Scenarios", icon: FolderKanban },
  { to: "/compare", label: "Compare", icon: GitCompareArrows },
  { to: "/how-we-decide", label: "How We Decide", icon: Scale },
];

export function Navbar({ config }) {
  const { pathname } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const sys = config?.system;

  return (
    <header className="sticky top-0 z-40 border-b border-[#e6e5ef]/90 dark:border-[#252a3b] bg-white/80 dark:bg-[#0c0e14]/80 backdrop-blur-lg transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Bold lowercase wordmark with coral dot (echoing DSM. / rotation.) */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="h-9 w-9 rounded-full bg-[#111319] dark:bg-white flex items-center justify-center relative shadow-sm group-hover:scale-105 transition-transform">
            <span className="w-3.5 h-3.5 rounded-full bg-[#3ecf7c] -translate-x-1" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff6b35] translate-x-0.5 -translate-y-1 absolute right-1.5 top-2.5" />
          </span>
          <span className="text-xl font-extrabold tracking-[-0.04em] text-[#111319] dark:text-white">
            cloudwise<span className="text-[#ff6b35]">.</span>
          </span>
        </Link>

        {/* Pill navigation */}
        <nav className="flex items-center gap-1 overflow-x-auto py-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active =
              to === "/"
                ? pathname === "/"
                : pathname === to || (to === "/scenarios" && pathname.startsWith("/scenario/"));

            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                  active
                    ? "bg-[#111319] text-white dark:bg-white dark:text-[#111319] shadow-xs"
                    : "text-[#555b6e] dark:text-[#9aa2b8] hover:text-[#111319] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10"
                }`}
              >
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: parameter pill + crisp Night Mode toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffd13b]/25 dark:bg-[#ffd13b]/15 text-[#7a5800] dark:text-[#ffd966] border border-[#ffd13b]/40 text-[11px] font-bold font-mono-num">
            {sys
              ? `${Math.round(sys.targetUtilisation * 100)}% · min ${sys.minInstances} · ${sys.scaleUpDelayHours}h`
              : "Connecting…"}
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to night mode"}
            title={isDark ? "Light mode" : "Night mode"}
            className="cw-pill-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#e6e5ef] dark:border-[#2a3045] bg-white dark:bg-[#1a1e2e] text-[#111319] dark:text-[#f4f5f9] text-xs font-bold shadow-xs cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#ffd13b]" />
                <span className="hidden sm:inline">Day</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#ab68e8]" />
                <span className="hidden sm:inline">Night</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
