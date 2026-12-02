import React from "react";
import { ArrowUpRight, Code2, GitPullRequest, Trophy, Layers } from "lucide-react";
import { PixelWorkbench } from "./PixelWorkbench";
import { pixelAudio } from "../utils/pixelAudio";

interface HeroProps {
  isDark: boolean;
  onSeeWorks?: () => void;
  onReachOut?: () => void;
  onOpenResume?: () => void;
}

const HIGHLIGHTS = [
  { icon: GitPullRequest, value: "168+", label: "Merged PRs" },
  { icon: Code2, value: "102", label: "Repositories" },
  { icon: Trophy, value: "Top 50", label: "MLH Midnight" },
  { icon: Layers, value: "₹50K+", label: "OSS Bounties" },
];

export const Hero: React.FC<HeroProps> = ({
  isDark,
  onSeeWorks,
  onReachOut,
  onOpenResume,
}) => {
  return (
    <section
      id="hero"
      className="relative w-full pt-24 sm:pt-28 pb-14 md:pb-20 border-b-2 border-px-border bg-pixel-dots overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Clean Editorial Identity */}
          <div className="lg:col-span-7 flex flex-col items-start">
            {/* Availability Status Chip */}
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 border-2 border-px-border bg-px-surface shadow-px-sm font-mono text-[11px] font-semibold tracking-wider uppercase">
              <span className="w-2 h-2 bg-px-ok inline-block animate-cursor-blink" />
              <span className="text-px-ink">OPEN TO INTERNSHIPS &amp; FULL-STACK / AI ROLES</span>
            </div>

            {/* Tagline Prompt */}
            <div className="font-mono text-xs sm:text-sm text-px-muted mb-2 flex items-center gap-1.5">
              <span className="text-px-accent font-bold">~/</span>
              <span>durgapur.in</span>
              <span className="text-px-hairline">/</span>
              <span className="text-px-ink font-semibold">whoami</span>
            </div>

            {/* Clean Crisp Pixel Headline */}
            <h1 className="font-display font-bold text-4xl sm:text-5xl md:text-6xl leading-[1.02] tracking-tight text-px-ink uppercase mb-5">
              MD JUBER
              <span className="block text-px-accent mt-1">
                QURAISHI
                <span className="inline-block w-4 sm:w-5 h-[0.16em] bg-px-accent ml-2 align-baseline animate-cursor-blink" />
              </span>
            </h1>

            {/* Crisp Bio Copy */}
            <div className="border-l-4 border-px-accent pl-4 mb-8 max-w-xl">
              <p className="text-base sm:text-lg text-px-muted leading-relaxed">
                Software &amp; AI Engineer shipping{" "}
                <span className="text-px-ink font-medium">autonomous agents</span>,{" "}
                <span className="text-px-ink font-medium">RAG pipelines</span>, and{" "}
                <span className="text-px-ink font-medium">open-source systems</span>{" "}
                built to run reliably in production.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 mb-10">
              <button
                type="button"
                onClick={() => {
                  pixelAudio.blip(580);
                  onSeeWorks?.();
                }}
                className="px-btn inline-flex items-center gap-2 bg-px-accent text-px-accent-ink px-5 py-3 font-mono text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer"
              >
                <span>Explore Work</span>
                <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
              </button>

              <a
                href="https://github.com/codewithzubair07"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => pixelAudio.tick()}
                className="px-btn inline-flex items-center gap-2 bg-px-surface text-px-ink px-5 py-3 font-mono text-xs sm:text-sm font-bold uppercase tracking-wider"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
                <span>GitHub</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  pixelAudio.tick();
                  onOpenResume?.();
                }}
                className="px-btn inline-flex items-center gap-1.5 bg-px-alt text-px-ink px-4 py-3 font-mono text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer"
              >
                <span>CV.PDF</span>
              </button>
            </div>

            {/* Compact Telemetry Strip */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 border-2 border-px-border bg-px-surface shadow-px">
              {HIGHLIGHTS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`group p-3 sm:p-3.5 hover:bg-px-alt transition-colors ${
                      idx > 0 ? "border-t-2 sm:border-t-0 sm:border-l-2 border-px-border" : ""
                    } ${idx === 1 ? "border-l-2 border-t-0" : ""} ${
                      idx === 3 ? "border-l-2" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between text-px-muted mb-1">
                      <span className="font-mono text-[10px] uppercase tracking-wider">
                        {item.label}
                      </span>
                      <Icon className="w-3.5 h-3.5 text-px-accent group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="font-display font-bold text-lg sm:text-xl text-px-ink group-hover:text-px-accent transition-colors tabular-nums">
                      {item.value}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Interactive Pixel Workbench Diorama */}
          <div className="lg:col-span-5">
            <PixelWorkbench
              isDark={isDark}
              onSeeWorks={onSeeWorks}
              onReachOut={onReachOut}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
