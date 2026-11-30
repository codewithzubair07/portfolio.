import React, { useState } from "react";
import { ArrowUpRight, Clock, Calendar, X, FileText } from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface JournalEntry {
  id: string;
  number: string;
  title: string;
  highlight: string;
  readTime: string;
  date: string;
  category: string;
  excerpt: string;
}

const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: "autonomous-ai-chief-of-staff",
    number: "01",
    title: "Building Autonomous",
    highlight: "AI Chiefs of Staff",
    readTime: "5 min read",
    date: "Oct 2026",
    category: "AI Agents & Voice",
    excerpt:
      "How to build a 24/7 AI assistant integrating Voxtral speech-to-text, Gemini & OpenRouter LLMs, ElevenLabs voice cloning, and ChromaDB persistent memory with sub-3s response time.",
  },
  {
    id: "vernacular-rag-systems",
    number: "02",
    title: "Multi-Modal RAG in",
    highlight: "Vernacular Languages",
    readTime: "6 min read",
    date: "Sep 2026",
    category: "RAG & Public Tech",
    excerpt:
      "Architecting Scheme Setu: extracting eligibility criteria, checking missing caste/income certificates, and returning audio replies in Hinglish across Telegram and FastAPI.",
  },
  {
    id: "sub-2s-whatsapp-agents",
    number: "03",
    title: "Sub-2s WhatsApp Agents with",
    highlight: "Groq & Llama 3 70B",
    readTime: "4 min read",
    date: "Aug 2026",
    category: "High-Speed Inference",
    excerpt:
      "Building Nexus: ultra-low latency WhatsApp conversational CRM using Groq's LPUs, Gmail alerts every 30 minutes, and SQLite lead storage.",
  },
  {
    id: "merging-168-open-source-prs",
    number: "04",
    title: "Lessons from Merging",
    highlight: "168 Open-Source PRs",
    readTime: "7 min read",
    date: "Jul 2026",
    category: "Open Source & Web3",
    excerpt:
      "Key takeaways from contributing across 102 repositories (GSSoC '26, Drips Wave, Rust mutation fuzzing, WebSocket auth hardening, and earning INR 50,000+ in bounties).",
  },
];

export const Journal: React.FC = () => {
  const [activeArticle, setActiveArticle] = useState<JournalEntry | null>(null);

  return (
    <section id="journal" className="py-16 md:py-24 border-b-2 border-px-border bg-px-surface">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 pb-8 border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-ink text-px-bg">
                04
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                Technical Writing
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              Engineering Notes
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-lg leading-relaxed">
              Field notes on autonomous agent pipelines, vernacular RAG architecture, and shipping open-source fixes cleanly.
            </p>
          </div>
          <span className="font-mono text-xs text-px-muted">
            {JOURNAL_ENTRIES.length} PUBLISHED LOGS
          </span>
        </div>

        {/* Crisp Index Table */}
        <div className="border-2 border-px-border bg-px-bg divide-y-2 divide-px-border shadow-px">
          {JOURNAL_ENTRIES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                pixelAudio.blip(520);
                setActiveArticle(entry);
              }}
              className="w-full text-left p-4 sm:px-6 sm:py-5 hover:bg-px-alt transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer group"
            >
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <span className="font-display font-bold text-sm px-2 py-1 border-2 border-px-border bg-px-surface text-px-accent shrink-0">
                  {entry.number}
                </span>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-px-muted mb-0.5">
                    {entry.category}
                  </div>
                  <h3 className="font-display font-bold text-base sm:text-xl text-px-ink group-hover:text-px-accent transition-colors">
                    {entry.title} <span>{entry.highlight}</span>
                  </h3>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 font-mono text-xs text-px-muted shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {entry.readTime}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {entry.date}
                </span>
                <span className="w-8 h-8 border-2 border-px-border bg-px-surface group-hover:bg-px-accent group-hover:text-px-accent-ink flex items-center justify-center transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Clean Pixel Window Reader Modal */}
      {activeArticle && (
        <div
          onClick={() => setActiveArticle(null)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="px-box w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-xs font-bold">
              <span className="inline-flex items-center gap-2 text-px-ink">
                <FileText className="w-3.5 h-3.5 text-px-accent" />
                LOG_{activeArticle.number}.TXT
              </span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="p-1 border border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
                aria-label="Close article"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 md:p-8 overflow-y-auto">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-px-muted uppercase tracking-wider mb-3">
                <span className="text-px-accent font-bold">{activeArticle.category}</span>
                <span>/</span>
                <span>{activeArticle.date}</span>
                <span>/</span>
                <span>{activeArticle.readTime}</span>
              </div>

              <h3 className="font-display font-bold text-2xl sm:text-3xl text-px-ink leading-tight mb-5">
                {activeArticle.title} {activeArticle.highlight}
              </h3>

              <p className="text-base text-px-ink leading-relaxed mb-4">
                {activeArticle.excerpt}
              </p>

              <p className="text-sm text-px-muted leading-relaxed mb-8">
                Building reliable autonomous agents requires obsessive focus on failure modes: token timeouts,
                stale context drift, and API rate normalization. Solving these in production is where real software engineering begins.
              </p>

              <div className="border-t-2 border-px-hairline pt-5 flex justify-between items-center font-mono text-xs">
                <span className="text-px-muted">MD JUBER QURAISHI</span>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-btn px-4 py-2 bg-px-ink text-px-bg font-bold uppercase cursor-pointer"
                >
                  Close Log
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Journal;
