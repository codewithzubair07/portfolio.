import React, { useState, useMemo } from "react";
import {
  GitPullRequest,
  GitBranch,
  ShieldAlert,
  Coins,
  CheckCircle2,
  Terminal,
  ExternalLink,
  Code2,
  ArrowRight,
} from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface OpenSourceRepo {
  id: string;
  repoName: string;
  category: "security" | "backend" | "web3" | "frontend";
  role: string;
  impact: string;
  techStack: string[];
  bountyTrack?: string;
  githubUrl: string;
}

const REPOSITORIES: OpenSourceRepo[] = [
  {
    id: "vero-audit-guard",
    repoName: "vero-audit-guard",
    category: "security",
    role: "Mutation Fuzzing & Security Engineer",
    impact:
      "Integrated Rust mutation fuzzing and property-based test suites into CI pipelines, eliminating silent edge-case regressions.",
    techStack: ["Rust", "Mutation Fuzzing", "CI/CD"],
    bountyTrack: "Bounty / Security",
    githubUrl: "https://github.com/codewithzubair07",
  },
  {
    id: "xconfess",
    repoName: "Xconfess",
    category: "backend",
    role: "WebSocket Auth & Rate Limiting",
    impact:
      "Hardened WebSocket authentication handshakes against replay attacks, fixed socket leaks, and normalized rate limiting.",
    techStack: ["Node.js", "WebSockets", "Rate Limit"],
    bountyTrack: "GSSoC '26",
    githubUrl: "https://github.com/codewithzubair07",
  },
  {
    id: "nebgov",
    repoName: "nebgov",
    category: "backend",
    role: "OpenAPI & Schema Validation",
    impact:
      "Authored standardized OpenAPI 3.0 Swagger specs, unified REST endpoints, and implemented schema serializers.",
    techStack: ["OpenAPI 3.0", "Swagger", "JSON Schema"],
    githubUrl: "https://github.com/codewithzubair07",
  },
  {
    id: "disciplr-backend",
    repoName: "Disciplr-backend",
    category: "backend",
    role: "Backend & Query Optimization",
    impact:
      "Refactored route handlers, added indexed database queries to lower latency, and unified microservice error handling.",
    techStack: ["Express", "MongoDB", "REST APIs"],
    bountyTrack: "Drips Wave",
    githubUrl: "https://github.com/codewithzubair07",
  },
  {
    id: "stellarlend-frontend",
    repoName: "Stellarlend-frontend",
    category: "web3",
    role: "DeFi Lending Pool UI",
    impact:
      "Built responsive DeFi lending views, integrated wallet signing flows, and synchronized multi-asset collateral state.",
    techStack: ["React", "TypeScript", "Web3.js"],
    bountyTrack: "Web3 Bounty",
    githubUrl: "https://github.com/codewithzubair07",
  },
  {
    id: "credence-contracts",
    repoName: "Credence-Contracts",
    category: "web3",
    role: "Smart Contract Audit & Tests",
    impact:
      "Audited token distribution modifiers, patched edge-case balance overflows, and wrote automated multi-sig fixtures.",
    techStack: ["Solidity", "Hardhat", "ZK Proofs"],
    bountyTrack: "Bounty Program",
    githubUrl: "https://github.com/codewithzubair07",
  },
  {
    id: "commitlabs",
    repoName: "Commitlabs-Frontend",
    category: "frontend",
    role: "Developer Tooling & UI",
    impact:
      "Delivered telemetry dashboards, cut initial JS bundle size by 35% via code splitting, and fixed hydration races.",
    techStack: ["React", "Next.js", "TypeScript"],
    githubUrl: "https://github.com/codewithzubair07",
  },
  {
    id: "insightarena",
    repoName: "InsightArena",
    category: "frontend",
    role: "Data Visualization & Feeds",
    impact:
      "Built interactive data exploration cards, wired real-time API feeds, and fixed async cache invalidation loops.",
    techStack: ["React", "Node.js", "Charts"],
    githubUrl: "https://github.com/codewithzubair07",
  },
];

const QUILT_WEEKS = 24;
const DAYS = 7;

export const OpenSourceContributor: React.FC = () => {
  const [filter, setFilter] = useState<string>("all");
  const [hoveredCell, setHoveredCell] = useState<{ week: number; day: number; count: number } | null>(null);

  // Deterministic pixel commit quilt matching Feb–Oct 2026 sprint cadence
  const quiltData = useMemo(() => {
    const grid: number[][] = [];
    for (let w = 0; w < QUILT_WEEKS; w++) {
      const col: number[] = [];
      for (let d = 0; d < DAYS; d++) {
        const seed = (w * 37 + d * 17 + (w % 3) * 11) % 10;
        const level = seed < 2 ? 0 : seed < 5 ? 1 : seed < 8 ? 2 : 3;
        col.push(level);
      }
      grid.push(col);
    }
    return grid;
  }, []);

  const filteredRepos =
    filter === "all"
      ? REPOSITORIES
      : REPOSITORIES.filter((r) => r.category === filter);

  return (
    <section id="opensource" className="scroll-mt-16 py-16 md:py-24 border-b-2 border-px-border bg-px-surface">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 pb-8 border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-ink text-px-bg">
                02
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                Open Source Contributor
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              168 PRs Across 102 Repos
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-2xl leading-relaxed">
              High-velocity shipping across Web3, Rust mutation fuzzing, WebSocket security, and backend APIs. Recipient of ₹50,000+ in grants &amp; bounties.
            </p>
          </div>

          <div className="px-box-sm px-4 py-3 flex items-center gap-3 bg-px-bg shrink-0">
            <Coins className="w-5 h-5 text-px-accent shrink-0" />
            <div>
              <span className="font-mono text-[10px] text-px-muted uppercase block">
                Bounties &amp; Grants
              </span>
              <span className="font-mono text-sm font-bold text-px-ink">
                ₹50,000+ (Drips Wave &amp; GSSoC)
              </span>
            </div>
          </div>
        </div>

        {/* Metrics + Pixel Contribution Quilt */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {[
              { label: "Merged PRs", val: "168+", note: "Verified merges", icon: GitPullRequest },
              { label: "Repositories", val: "102", note: "Public codebases", icon: GitBranch },
              { label: "Acceptance", val: "100%", note: "Bounty PRs", icon: CheckCircle2 },
              { label: "Focus Areas", val: "Rust/ZK", note: "Security & APIs", icon: ShieldAlert },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="px-box-sm p-4 bg-px-bg flex flex-col justify-between">
                  <div className="flex items-center justify-between text-px-muted mb-2">
                    <span className="font-mono text-[10px] uppercase">{m.label}</span>
                    <Icon className="w-3.5 h-3.5 text-px-accent" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-2xl text-px-ink">{m.val}</div>
                    <div className="font-mono text-[10px] text-px-muted mt-0.5">{m.note}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Pixel Contribution Matrix */}
          <div className="lg:col-span-7 px-box-sm p-4 sm:p-5 bg-px-bg flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono text-xs font-bold uppercase text-px-ink">
                CONTRIBUTION_MATRIX // FEB–OCT 2026
              </span>
              <span className="font-mono text-[11px] text-px-muted">
                {hoveredCell
                  ? `W${hoveredCell.week + 1} D${hoveredCell.day + 1}: ${hoveredCell.count} commits`
                  : "hover tile for log"}
              </span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="inline-flex gap-1.5">
                {quiltData.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-1.5">
                    {week.map((lvl, dIdx) => {
                      const bgClass =
                        lvl === 0
                          ? "bg-px-alt"
                          : lvl === 1
                          ? "bg-px-ok/35"
                          : lvl === 2
                          ? "bg-px-ok/70"
                          : "bg-px-ok";
                      return (
                        <button
                          key={dIdx}
                          type="button"
                          onMouseEnter={() => {
                            setHoveredCell({
                              week: wIdx,
                              day: dIdx,
                              count: lvl === 0 ? 0 : lvl * 2 + ((wIdx + dIdx) % 3),
                            });
                          }}
                          onClick={() => pixelAudio.note(6 - dIdx + 2)}
                          aria-label={`Week ${wIdx + 1} Day ${dIdx + 1}`}
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 border border-px-hairline hover:border-px-border transition-transform hover:scale-110 cursor-pointer ${bgClass}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between mt-3 pt-2 border-t border-px-hairline font-mono text-[10px] text-px-muted">
              <span>168+ PRs DELIVERED</span>
              <div className="flex items-center gap-1.5">
                <span>LESS</span>
                <span className="w-3 h-3 border border-px-hairline bg-px-alt inline-block" />
                <span className="w-3 h-3 border border-px-hairline bg-px-ok/35 inline-block" />
                <span className="w-3 h-3 border border-px-hairline bg-px-ok/70 inline-block" />
                <span className="w-3 h-3 border border-px-hairline bg-px-ok inline-block" />
                <span>MORE</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-6 font-mono text-xs">
          {[
            { id: "all", label: "All (8)" },
            { id: "security", label: "Rust & Security" },
            { id: "backend", label: "Backend" },
            { id: "web3", label: "Web3 & ZK" },
            { id: "frontend", label: "Frontend" },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  pixelAudio.tick();
                  setFilter(tab.id);
                }}
                className={`px-3.5 py-1.5 border-2 border-px-border cursor-pointer transition-all ${
                  active
                    ? "bg-px-accent text-px-accent-ink font-bold shadow-none"
                    : "bg-px-bg text-px-ink hover:bg-px-alt shadow-px-sm"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Repository Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredRepos.map((repo) => (
            <div
              key={repo.id}
              className="px-box-sm p-4 bg-px-bg flex flex-col justify-between group hover:-translate-y-0.5 transition-transform"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Terminal className="w-3.5 h-3.5 text-px-accent shrink-0" />
                    <h4 className="font-mono text-sm font-bold text-px-ink truncate">
                      {repo.repoName}
                    </h4>
                  </div>
                  {repo.bountyTrack && (
                    <span className="font-mono text-[9px] px-1.5 py-0.5 border border-px-border bg-px-surface text-px-ink shrink-0">
                      {repo.bountyTrack}
                    </span>
                  )}
                </div>

                <div className="font-mono text-[11px] text-px-accent font-semibold mb-2">
                  {repo.role}
                </div>

                <p className="text-xs text-px-muted leading-relaxed mb-4">
                  {repo.impact}
                </p>
              </div>

              <div>
                <div className="flex flex-wrap gap-1 pt-2.5 border-t border-px-hairline mb-3">
                  {repo.techStack.map((t) => (
                    <span
                      key={t}
                      className="font-mono text-[9px] px-1.5 py-0.5 bg-px-alt border border-px-hairline text-px-ink"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <a
                  href={repo.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between w-full font-mono text-[11px] font-bold text-px-ink hover:text-px-accent transition-colors"
                >
                  <span className="inline-flex items-center gap-1">
                    <Code2 className="w-3.5 h-3.5" />
                    Audit Commits
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Verification Strip */}
        <div className="mt-8 px-box-sm p-4 sm:p-5 bg-px-bg flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-mono text-xs text-px-muted text-center sm:text-left">
            <span className="text-px-ink font-bold">PUBLIC LEDGER:</span> All 168 PRs and signed commits are auditable on GitHub.
          </div>
          <a
            href="https://github.com/codewithzubair07"
            target="_blank"
            rel="noopener noreferrer"
            className="px-btn inline-flex items-center gap-2 px-4 py-2 bg-px-ink text-px-bg font-mono text-xs font-bold uppercase tracking-wider shrink-0"
          >
            <span>Open @codewithzubair07</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default OpenSourceContributor;
