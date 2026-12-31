import { Link } from "react-router-dom";
import { ArrowDownRight } from "lucide-react";

/**
 * Playful Swiss / Bauhaus geometric hero inspired by Nunito, DSM & Rotation.
 * Crisp inline SVGs so every shape renders razor-sharp in both light & night mode.
 */
export function GeometricHero({ onJumpToCalculator }) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-[#e6e5ef] dark:border-[#252a3b] bg-white/90 dark:bg-[#141722]/90 shadow-[0_18px_50px_-24px_rgba(17,19,25,0.12)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] cw-dot-grid px-6 py-9 sm:px-10 sm:py-12 no-print">
      {/* Subtle geometric corner accents (echoing DSM shots) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 80 80"
        className="pointer-events-none absolute top-0 right-0 w-16 h-16 sm:w-20 sm:h-20 opacity-90"
      >
        <polygon points="0,0 80,0 80,80" fill="#ab68e8" fillOpacity="0.85" />
        <polygon points="38,0 80,0 80,42" fill="#ff6b35" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 80 80"
        className="pointer-events-none absolute bottom-0 left-0 w-12 h-12 sm:w-16 sm:h-16 opacity-90"
      >
        <polygon points="0,80 0,20 60,80" fill="#3ecf7c" fillOpacity="0.9" />
      </svg>

      <div className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-8 lg:gap-6 items-center">
        {/* Left: Bold geometric headline with inline nodes */}
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#ff6b35]/10 text-[#d94d1a] dark:bg-[#ff6b35]/20 dark:text-[#ff9c75] border border-[#ff6b35]/25">
            <span className="h-2 w-2 rounded-full bg-[#ff6b35]" />
            ABES Cloud Rate Card · Problem 2
          </div>

          <h1 className="text-[2.35rem] sm:text-5xl xl:text-[3.6rem] font-extrabold tracking-[-0.04em] leading-[1.06] text-[#111319] dark:text-[#f4f5f9]">
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-2">
              <span>size</span>
              {/* Green circle arrow badge (from Nunito hero) */}
              <span className="inline-flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#3ecf7c] text-[#111319] shadow-sm cw-float align-middle">
                <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
              {/* Blue-purple toggle capsule */}
              <span className="inline-flex items-center justify-end w-20 sm:w-24 h-10 sm:h-12 rounded-full bg-gradient-to-r from-[#ab68e8] to-[#3b6cf7] p-1 shadow-inner align-middle">
                <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white dark:bg-[#0c0e14] flex items-center justify-center shadow-md">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3b6cf7]" />
                </span>
              </span>
              <span>smarter,</span>
            </span>

            <span className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-1.5">
              {/* Two-tone pill divider */}
              <span className="inline-flex items-center justify-center px-3 h-10 sm:h-11 rounded-full bg-[#ffd13b] text-[#111319] shadow-sm cw-float-delay">
                <span className="w-2.5 h-2.5 rounded-full bg-[#3b6cf7] mr-1.5" />
                <span className="w-5 h-1 rounded-full bg-[#111319]" />
              </span>
              <span>scale</span>
              <span className="relative inline-block isolate">
                <span>faster</span>
                <span className="text-[#ff6b35]">.</span>
                <span className="absolute -bottom-1 left-0 right-1 h-2 bg-[#3ecf7c]/55 dark:bg-[#3ecf7c]/45 -z-10 rounded-full" />
              </span>
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#555b6e] dark:text-[#9aa2b8] max-w-xl leading-relaxed">
            Pick the right <strong className="text-[#111319] dark:text-white">service &amp; deployment model</strong>, compare 30-day ABES Cloud pricing, and simulate elastic scaling with the 1-hour delay — all backed live by Node.js, Express &amp; Neon Postgres.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onJumpToCalculator}
              className="cw-pill-btn inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111319] dark:bg-white text-white dark:text-[#111319] text-sm font-bold shadow-[0_10px_25px_-10px_rgba(17,19,25,0.45)] cursor-pointer"
            >
              Launch Calculator
              <ArrowDownRight className="w-4 h-4" />
            </button>
            <Link
              to="/how-we-decide"
              className="inline-flex items-center px-4 py-2.5 rounded-full text-sm font-semibold text-[#111319] dark:text-[#e2e6f3] underline underline-offset-4 decoration-[#ff6b35] decoration-2 hover:text-[#ff6b35] transition-colors"
            >
              See how we decide
            </Link>
          </div>
        </div>

        {/* Right: Playful geometric collage inspired by Rotation / Nunito / Typescale */}
        <div className="hidden md:flex justify-center lg:justify-end">
          <svg
            viewBox="0 0 380 260"
            className="w-full max-w-[380px] h-auto"
            aria-hidden="true"
          >
            {/* Dashed curved connector */}
            <path
              d="M 52 135 C 95 135, 92 66, 152 66"
              fill="none"
              stroke="currentColor"
              className="text-[#111319] dark:text-[#f4f5f9]"
              strokeWidth="2.5"
              strokeDasharray="7 6"
              strokeLinecap="round"
            />
            <circle cx="52" cy="135" r="5" fill="#3b6cf7" />

            {/* Coral tall capsule with arrow slider (Typescale shot) */}
            <rect x="20" y="34" width="66" height="192" rx="33" fill="#ff6b35" />
            <line x1="53" y1="74" x2="53" y2="188" stroke="#111319" strokeWidth="6" strokeLinecap="round" />
            <path d="M40 89 L53 72 L66 89" fill="none" stroke="#111319" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="53" cy="188" r="14" fill="#111319" />
            <circle cx="53" cy="188" r="6" fill="#ffffff" />
            <rect x="43" y="128" width="20" height="8" rx="4" fill="#ffffff" />

            {/* Lavender & Mint half-circles (DSM shot) */}
            <path d="M108 28 A42 42 0 0 1 108 112 Z" fill="#ab68e8" />
            <path d="M158 28 A42 42 0 0 1 158 112 Z" fill="#3ecf7c" />

            {/* Wireframe pill grid (Rotation shot) */}
            <rect
              x="212"
              y="28"
              width="126"
              height="52"
              rx="26"
              fill="none"
              stroke="currentColor"
              className="text-[#111319] dark:text-[#f4f5f9]"
              strokeWidth="2"
            />
            <line x1="254" y1="28" x2="254" y2="80" stroke="currentColor" className="text-[#111319] dark:text-[#f4f5f9]" strokeWidth="2" />
            <line x1="296" y1="28" x2="296" y2="80" stroke="currentColor" className="text-[#111319] dark:text-[#f4f5f9]" strokeWidth="2" />
            <line x1="212" y1="54" x2="338" y2="54" stroke="currentColor" className="text-[#111319] dark:text-[#f4f5f9]" strokeWidth="2" />

            {/* Center mini analytics card (Nunito Work smarter shot) */}
            <g transform="translate(116, 128)">
              <rect
                width="148"
                height="92"
                rx="18"
                className="fill-white dark:fill-[#1d2130] stroke-[#e6e5ef] dark:stroke-[#30364d]"
                strokeWidth="1.5"
              />
              <circle cx="22" cy="20" r="4" fill="#ff6b35" />
              <circle cx="35" cy="20" r="4" fill="#ffd13b" />
              <circle cx="48" cy="20" r="4" fill="#3ecf7c" />
              <rect x="22" y="54" width="12" height="22" rx="6" fill="#111319" className="dark:fill-[#e2e6f3]" />
              <rect x="44" y="42" width="12" height="34" rx="6" fill="#3ecf7c" />
              <rect x="66" y="48" width="12" height="28" rx="6" fill="#3b6cf7" />
              <rect x="88" y="34" width="12" height="42" rx="6" fill="#ab68e8" />
              <rect x="110" y="50" width="12" height="26" rx="6" fill="#ff6b35" />
            </g>

            {/* Blue arch + quarter yellow circle */}
            <circle cx="316" cy="144" r="38" fill="#3b6cf7" />
            <circle cx="316" cy="144" r="16" fill="#faf9f7" className="dark:fill-[#141722]" />

            {/* Triangles */}
            <polygon points="282,226 334,226 282,174" fill="#ffd13b" />
            <polygon points="318,226 364,226 364,180" fill="#3ecf7c" />

            {/* Sparkles */}
            <path d="M196 100 L199 109 L208 112 L199 115 L196 124 L193 115 L184 112 L193 109 Z" fill="#ffd13b" />
            <path d="M352 72 L354 78 L360 80 L354 82 L352 88 L350 82 L344 80 L350 78 Z" fill="#3b6cf7" />
          </svg>
        </div>
      </div>

      {/* 3 mini geometric feature badges (mirroring Image #6 bottom row) */}
      <div className="relative mt-8 pt-6 border-t border-[#e6e5ef]/90 dark:border-[#252a3b] grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="flex items-start gap-3">
          <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
            <polygon points="4,4 22,4 22,22" fill="#ab68e8" />
            <circle cx="26" cy="14" r="8" fill="#ff6b35" />
            <polygon points="10,22 28,22 10,38" fill="#3ecf7c" />
          </svg>
          <div>
            <div className="text-xs font-bold text-[#111319] dark:text-white">6-Way Cost Matrix</div>
            <p className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
              On-demand, reserved, PaaS, SaaS, on-prem &amp; mixed plan separated clearly.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 sm:border-l sm:border-[#e6e5ef] sm:dark:border-[#252a3b] sm:pl-5">
          <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
            <circle cx="13" cy="13" r="8" fill="#ff6b35" />
            <circle cx="27" cy="13" r="8" fill="#ab68e8" />
            <polygon points="5,20 35,20 20,38" fill="#ffd13b" />
          </svg>
          <div>
            <div className="text-xs font-bold text-[#111319] dark:text-white">24h Elasticity Sim</div>
            <p className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
              Spot waste %, monthly savings, and every SLA breach hour from 1h delay.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 sm:border-l sm:border-[#e6e5ef] sm:dark:border-[#252a3b] sm:pl-5">
          <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
            <polygon points="4,4 22,22 4,22" fill="#3ecf7c" />
            <circle cx="26" cy="12" r="7" fill="#3b6cf7" />
            <polygon points="10,22 36,22 24,38" fill="#ff6b35" />
          </svg>
          <div>
            <div className="text-xs font-bold text-[#111319] dark:text-white">Break-Even &amp; PDF</div>
            <p className="text-[11px] text-[#555b6e] dark:text-[#9aa2b8] mt-0.5">
              60-month CapEx vs OpEx chart, shareable URLs, and 1-click PDF export.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
