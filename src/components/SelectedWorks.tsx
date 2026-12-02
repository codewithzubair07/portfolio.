import React, { useState } from "react";
import {
  ArrowRight,
  X,
  Calendar,
  ExternalLink,
  ArrowUpRight,
  Volume2,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface Project {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  image: string;
  summary: string;
  client: string;
  badge: string;
  deliverables: string[];
  previewComponent: "waveform" | "chat" | "lpu" | "zk";
  githubUrl?: string;
}

const PROJECTS: Project[] = [
  {
    id: "particle-agent",
    number: "01",
    title: "Particle — AI Chief of Staff",
    subtitle: "24/7 autonomous daemon with Voxtral STT & ElevenLabs voice",
    category: "Autonomous Agent & Voice AI",
    year: "2026",
    badge: "SUB-3S VOICE",
    image: "/images/particle.jpg",
    summary:
      "A 24/7 autonomous AI assistant running continuously as an Ubuntu systemd daemon. Listens via Voxtral STT, searches persistent context in ChromaDB, queries Gemini 1.5 Pro / OpenRouter models, and speaks using cloned ElevenLabs synthetic voice with sub-3s latency. Automates Gmail, calendar scheduling, and Telegram briefings end to end.",
    client: "Production Agent / 24/7 Daemon",
    deliverables: [
      "Voxtral STT",
      "Gemini & ElevenLabs",
      "ChromaDB Memory",
      "Selenium Web",
      "Docker & systemd",
    ],
    previewComponent: "waveform",
    githubUrl: "https://github.com/codewithzubair07/particle-agent",
  },
  {
    id: "scheme-setu",
    number: "02",
    title: "Scheme Setu",
    subtitle: "Hinglish welfare assistant with missing-certificate validation",
    category: "Welfare Scheme RAG",
    year: "2026",
    badge: "VERNACULAR RAG",
    image: "/images/scheme-setu.jpg",
    summary:
      "A Hinglish voice and text assistant that retrieves government welfare schemes using RAG across a Telegram bot and FastAPI web demo, with missing-certificate checks and audio guidance to assist citizens across Indian regional dialects.",
    client: "Civic Tech / Public Benefit",
    deliverables: [
      "FastAPI RAG Pipeline",
      "Hinglish NLP",
      "Telegram Bot",
      "Audio Guidance",
      "Certificate Verifier",
    ],
    previewComponent: "chat",
    githubUrl: "https://github.com/codewithzubair07/scheme-setu",
  },
  {
    id: "nexus-agent",
    number: "03",
    title: "Nexus — WhatsApp AI Agent",
    subtitle: "Sub-2s WhatsApp CRM agent with Groq Llama 3 70B & Gmail webhooks",
    category: "LLM Agent & CRM",
    year: "2026",
    badge: "1.4S GROQ LPU",
    image: "/images/nexus.jpg",
    summary:
      "A high-speed WhatsApp AI agent replying to DMs and groups in under 2 seconds using Groq's LPU running Llama 3 70B. Qualifies leads, dispatches Gmail alerts to sales teams every 30 minutes, and synchronizes data with an embedded zero-latency SQLite CRM.",
    client: "Sales & Operations Automation",
    deliverables: [
      "Groq Llama 3 70B",
      "WhatsApp Webhooks",
      "Gmail API Alerts",
      "SQLite CRM",
      "node-cron Scheduler",
    ],
    previewComponent: "lpu",
    githubUrl: "https://github.com/codewithzubair07/nexus-agent-",
  },
  {
    id: "prooflend",
    number: "04",
    title: "ProofLend — ZK Eligibility Agent",
    subtitle: "Conversational privacy underwriter with Compact ZK contracts",
    category: "Zero-Knowledge AI",
    year: "2025",
    badge: "TOP 50 MLH",
    image: "/images/prooflend.jpg",
    summary:
      "Placed Top 50 at the MLH Midnight Hackathon with a conversational AI agent that verifies loan eligibility while keeping income and bank records private, verified cryptographically via Compact zero-knowledge contracts.",
    client: "MLH Midnight Hackathon (AI Track)",
    deliverables: [
      "Compact Smart Contract",
      "Private Witness",
      "React Privacy UI",
      "Conversational AI",
      "Network Inspector",
    ],
    previewComponent: "zk",
    githubUrl: "https://github.com/codewithzubair07/prooflend",
  },
];

export const SelectedWorks: React.FC = () => {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [zkChecked, setZkChecked] = useState<boolean>(false);

  return (
    <section id="work" className="scroll-mt-16 py-16 md:py-24 border-b-2 border-px-border bg-px-bg">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6 pb-8 px-divider-wrap border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-accent text-px-accent-ink">
                01
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                Selected Engineering
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              Featured Projects
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-xl leading-relaxed">
              Production autonomous agents, multilingual RAG pipelines, and zero-knowledge apps built to ship cleanly.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              pixelAudio.tick();
              const el = document.getElementById("explorations");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
            className="px-btn self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-px-surface text-px-ink font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <span>Open Pixel Lab</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clean 2x2 Pixel Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {PROJECTS.map((project) => (
            <article
              key={project.id}
              onClick={() => {
                pixelAudio.blip(540);
                setActiveProject(project);
              }}
              className="px-box flex flex-col justify-between group cursor-pointer transition-transform duration-150 hover:-translate-y-1"
            >
              {/* Window Top Bar */}
              <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-[11px]">
                <span className="font-bold text-px-ink">
                  PRJ_{project.number} // {project.category}
                </span>
                <span className="px-2 py-0.5 border border-px-border bg-px-surface text-px-accent font-bold text-[10px]">
                  {project.badge}
                </span>
              </div>

              {/* Clean Thumbnail Frame */}
              <div className="relative h-48 sm:h-52 border-b-2 border-px-border overflow-hidden bg-px-alt">
                <img
                  src={project.image}
                  alt={project.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 bg-px-bg/95 border border-px-border font-mono text-[10px] font-bold text-px-ink">
                  {project.year}
                </div>
              </div>

              {/* Card Body + Interactive Micro Telemetry */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-px-ink group-hover:text-px-accent transition-colors leading-snug mb-1.5">
                    {project.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-px-muted leading-relaxed">
                    {project.subtitle}
                  </p>
                </div>

                {/* Micro Pixel Telemetry Preview */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="p-3 border-2 border-px-hairline bg-px-bg font-mono text-[11px]"
                >
                  {project.previewComponent === "waveform" && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="flex items-center gap-1.5 text-px-ink font-semibold">
                          <Volume2 className="w-3.5 h-3.5 text-px-accent" />
                          <span>Voxtral STT &rarr; ElevenLabs</span>
                        </span>
                        <span className="text-px-ok font-bold">2.78s</span>
                      </div>
                      <div className="flex items-end justify-between h-5 gap-1">
                        {[35, 75, 45, 95, 60, 30, 85, 50, 90, 65, 40, 80, 55, 70].map(
                          (h, idx) => (
                            <span
                              key={idx}
                              className="flex-1 bg-px-ink group-hover:bg-px-accent transition-colors"
                              style={{ height: `${h}%` }}
                            />
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {project.previewComponent === "chat" && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="flex items-center gap-1.5 text-px-ink font-semibold">
                          <Sparkles className="w-3.5 h-3.5 text-px-blue" />
                          <span>FastAPI RAG Engine</span>
                        </span>
                        <span className="text-px-blue font-bold">HINGLISH</span>
                      </div>
                      <div className="text-px-muted leading-snug">
                        &ldquo;Income Certificate verified [OK]. Missing: Caste Certificate.&rdquo;
                      </div>
                    </div>
                  )}

                  {project.previewComponent === "lpu" && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-px-ink font-semibold">
                        <MessageSquare className="w-3.5 h-3.5 text-px-ok" />
                        <span>Groq Llama 3 70B &bull; SQLite CRM</span>
                      </span>
                      <span className="text-px-ok font-bold shrink-0">&lt;1.8s</span>
                    </div>
                  )}

                  {project.previewComponent === "zk" && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-px-ink font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 text-px-amber" />
                        <span>
                          {zkChecked ? "Proof Verified • 0B Leak" : "Compact ZK Circuit"}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.blip(680);
                          setZkChecked((v) => !v);
                        }}
                        className="px-2 py-0.5 border border-px-border bg-px-surface hover:bg-px-alt text-px-ink font-bold text-[10px] cursor-pointer"
                      >
                        {zkChecked ? "PASS" : "VERIFY"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Footer Deliverables + Details Link */}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-px-hairline">
                  <div className="flex flex-wrap gap-1.5">
                    {project.deliverables.slice(0, 3).map((item) => (
                      <span
                        key={item}
                        className="font-mono text-[10px] px-2 py-0.5 border border-px-hairline bg-px-alt text-px-ink"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-px-ink group-hover:text-px-accent shrink-0">
                    <span>INSPECT</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Case Study Pixel Modal */}
      {activeProject && (
        <div
          onClick={() => setActiveProject(null)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="px-box w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            {/* Window Header */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-xs font-bold">
              <span>CASE_STUDY_{activeProject.number}.MD</span>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                className="p-1 border border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
                aria-label="Close project details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto">
              <div className="aspect-video w-full border-b-2 border-px-border bg-px-alt overflow-hidden">
                <img
                  src={activeProject.image}
                  alt={activeProject.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 md:p-8">
                <div className="flex items-center justify-between gap-4 font-mono text-xs text-px-muted mb-2">
                  <span>{activeProject.category}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {activeProject.year}
                  </span>
                </div>

                <h3 className="font-display font-bold text-2xl sm:text-3xl text-px-ink mb-3">
                  {activeProject.title}
                </h3>

                <p className="text-sm sm:text-base text-px-muted leading-relaxed mb-6">
                  {activeProject.summary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t-2 border-px-hairline">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-px-muted block mb-1">
                      Scope
                    </span>
                    <span className="font-mono text-xs font-semibold text-px-ink">
                      {activeProject.client}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-px-muted block mb-1.5">
                      Stack
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeProject.deliverables.map((d) => (
                        <span
                          key={d}
                          className="font-mono text-[10px] px-2 py-0.5 border border-px-border bg-px-alt text-px-ink"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {activeProject.githubUrl && (
                  <div className="mt-6 pt-4 border-t border-px-hairline flex justify-end">
                    <a
                      href={activeProject.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-btn inline-flex items-center gap-2 px-5 py-2.5 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase tracking-wider"
                    >
                      <span>View Source on GitHub</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default SelectedWorks;
