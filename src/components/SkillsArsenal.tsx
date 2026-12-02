import React, { useState } from "react";
import { Server, Terminal, Sparkles } from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface SkillCategory {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  skills: { name: string; level: string; bars: number; note: string }[];
}

const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "ai-agents",
    name: "AI & Autonomous Agents",
    icon: Sparkles,
    description:
      "Production architectures for conversational voice agents, multi-modal RAG pipelines, and tool-calling workflows.",
    skills: [
      { name: "Gemini & OpenRouter", level: "ADVANCED", bars: 5, note: "Multi-model orchestration" },
      { name: "RAG & ChromaDB", level: "PRODUCTION", bars: 5, note: "Vector & hybrid retrieval" },
      { name: "Groq (Llama 3 70B)", level: "HIGH-SPEED", bars: 4, note: "Sub-2s inference latency" },
      { name: "Voice AI & Cloning", level: "APPLIED", bars: 4, note: "ElevenLabs & Voxtral STT" },
      { name: "Google ADK & MCP", level: "CERTIFIED", bars: 4, note: "BigQuery & Cloud Run agents" },
      { name: "Selenium Automation", level: "PRACTICAL", bars: 4, note: "Autonomous web tasks" },
    ],
  },
  {
    id: "fullstack",
    name: "Full-Stack Web & APIs",
    icon: Server,
    description:
      "Resilient TypeScript & Python web applications, high-concurrency endpoints, and clean relational/document schemas.",
    skills: [
      { name: "React & Next.js", level: "CORE", bars: 5, note: "Component systems" },
      { name: "Node.js & Express", level: "CORE", bars: 5, note: "REST APIs & middleware" },
      { name: "FastAPI (Python)", level: "ADVANCED", bars: 5, note: "Async Python services" },
      { name: "TypeScript & JS", level: "FLUENT", bars: 5, note: "Strict end-to-end types" },
      { name: "MongoDB & MERN", level: "INTERNSHIP", bars: 4, note: "Ardent Software certified" },
      { name: "SQLite & SQL", level: "EMBEDDED", bars: 4, note: "Zero-latency state" },
    ],
  },
  {
    id: "systems-tools",
    name: "Systems, DevOps & OSS",
    icon: Terminal,
    description:
      "Containerized deployment, Linux administration, security hardening, and battle-tested open-source tooling.",
    skills: [
      { name: "Git & GitHub", level: "168+ PRS", bars: 5, note: "102 repos contributed" },
      { name: "Docker & systemd", level: "PRODUCTION", bars: 4, note: "24/7 daemon hosting" },
      { name: "Google Cloud Platform", level: "ACADEMY '26", bars: 4, note: "Cloud Run & BigQuery" },
      { name: "Linux & WSL2", level: "DAILY", bars: 5, note: "Ubuntu shell & scripting" },
      { name: "Rust (Fuzzing)", level: "SECURITY", bars: 3, note: "Mutation test harnesses" },
      { name: "WebSocket Hardening", level: "APPLIED", bars: 4, note: "Auth & rate limiting" },
    ],
  },
];

export const SkillsArsenal: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>("ai-agents");
  const current = SKILL_CATEGORIES.find((c) => c.id === activeTab) || SKILL_CATEGORIES[0];

  return (
    <section id="skills" className="scroll-mt-16 py-16 md:py-24 border-b-2 border-px-border bg-px-bg">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 pb-8 border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-accent text-px-accent-ink">
                03
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                Technical Stack
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              Engineering Arsenal
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-xl leading-relaxed">
              Practical tools and runtimes used across autonomous agents, production backends, and open-source sprints.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {SKILL_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = cat.id === activeTab;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    pixelAudio.tick();
                    setActiveTab(cat.id);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 border-2 border-px-border font-mono text-xs font-bold cursor-pointer transition-all ${
                    isActive
                      ? "bg-px-ink text-px-bg"
                      : "bg-px-surface text-px-ink hover:bg-px-alt shadow-px-sm"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-box p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-6 border-b border-px-hairline">
            <p className="font-mono text-xs sm:text-sm text-px-muted">
              {current.description}
            </p>
            <span className="font-mono text-[10px] font-bold text-px-accent shrink-0">
              [{current.skills.length} MODULES]
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {current.skills.map((skill) => (
              <div
                key={skill.name}
                className="p-4 border-2 border-px-hairline hover:border-px-border bg-px-bg transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-mono text-sm font-bold text-px-ink">
                      {skill.name}
                    </h4>
                    <p className="font-mono text-[11px] text-px-muted mt-0.5">
                      {skill.note}
                    </p>
                  </div>
                  <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 border border-px-border bg-px-surface text-px-accent shrink-0">
                    {skill.level}
                  </span>
                </div>

                {/* 5-segment crisp bitmap proficiency meter */}
                <div className="flex items-center gap-1" aria-label={`Level ${skill.bars} of 5`}>
                  {[1, 2, 3, 4, 5].map((seg) => (
                    <span
                      key={seg}
                      className={`h-2 flex-1 border border-px-border ${
                        seg <= skill.bars ? "bg-px-ink" : "bg-px-alt"
                      }`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SkillsArsenal;
