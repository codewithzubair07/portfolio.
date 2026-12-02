import React from "react";

interface StatItem {
  value: string;
  label: string;
  description: string;
}

const STATS: StatItem[] = [
  {
    value: "168+",
    label: "Merged Open-Source PRs",
    description:
      "Delivered end-to-end fixes across 102 repositories in Web3, backend APIs, and frontend ecosystems.",
  },
  {
    value: "₹50K+",
    label: "Bounties & Grants Earned",
    description:
      "Earned via Drips Wave, GSSoC '26, and open-source grant programs for high-impact technical contributions.",
  },
  {
    value: "Top 50",
    label: "MLH Midnight Hackathon",
    description:
      "Placed Top 50 in the global AI track with ProofLend, a zero-knowledge conversational eligibility agent.",
  },
];

export const Stats: React.FC = () => {
  return (
    <section id="stats" className="scroll-mt-16 py-14 md:py-20 border-b-2 border-px-border bg-px-surface">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-2.5 mb-8">
          <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-accent text-px-accent-ink">
            07
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
            Verified Impact
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="px-box-sm p-6 bg-px-bg flex flex-col justify-between"
            >
              <div>
                <div className="font-display font-bold text-4xl sm:text-5xl text-px-accent mb-3 tabular-nums">
                  {stat.value}
                </div>
                <h3 className="font-mono text-base font-bold text-px-ink mb-2">
                  {stat.label}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-px-muted leading-relaxed">
                {stat.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Stats;
