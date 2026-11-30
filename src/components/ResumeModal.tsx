import React from "react";
import {
  X,
  Briefcase,
  GraduationCap,
  Award,
  Code2,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

const GithubIcon: React.FC<{ className?: string }> = ({
  className = "w-3.5 h-3.5",
}) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
    />
  </svg>
);

interface ResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ResumeModal: React.FC<ResumeModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 md:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="px-box w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Pixel Window Title Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-xs font-bold shrink-0">
          <span>CURRICULUM_VITAE.PDF</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 border border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
            aria-label="Close resume"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto">
          {/* Header */}
          <div className="border-b-2 border-px-hairline pb-6 mb-6">
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-px-ink uppercase mb-1">
              Md Juber Quraishi
            </h2>
            <p className="font-mono text-xs sm:text-sm text-px-accent font-semibold">
              Full-Stack &amp; AI Developer &bull; 168 Merged Open-Source PRs
            </p>

            <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-px-muted mt-4">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                Durgapur, West Bengal, India
              </span>
              <a
                href="mailto:qjuber066@gmail.com"
                className="inline-flex items-center gap-1.5 hover:text-px-accent transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                qjuber066@gmail.com
              </a>
              <a
                href="tel:+918637069862"
                className="inline-flex items-center gap-1.5 hover:text-px-accent transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                +91 8637069862
              </a>
              <a
                href="https://github.com/codewithzubair07"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-px-accent transition-colors"
              >
                <GithubIcon className="w-3.5 h-3.5" />
                github.com/codewithzubair07
              </a>
            </div>
          </div>

          {/* Experience */}
          <div className="mb-7">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-px-muted font-bold mb-3">
              <Briefcase className="w-4 h-4 text-px-accent" />
              <span>Experience</span>
            </div>
            <div className="space-y-4">
              <div className="p-4 border-2 border-px-hairline bg-px-bg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                  <h4 className="font-mono text-sm font-bold text-px-ink">
                    Open-Source Contributor &bull; Drips Wave, GSSoC &apos;26 &amp; Bounty Programs
                  </h4>
                  <span className="font-mono text-xs text-px-muted">
                    Feb 2026 — Oct 2026
                  </span>
                </div>
                <ul className="text-xs text-px-muted space-y-1.5 list-disc list-inside leading-relaxed">
                  <li>
                    Merged 168 pull requests across 102 repositories (Web3, backend, and frontend), earning INR 50,000+ in bounties and grants.
                  </li>
                  <li>
                    Delivered fixes end to end across Disciplr-backend, Stellarlend-frontend, Commitlabs-Frontend, Credence-Contracts, and InsightArena.
                  </li>
                  <li>
                    Added OpenAPI/Swagger docs (nebgov), Rust mutation fuzzing (vero-audit-guard), and WebSocket auth hardening with rate-limit normalization (Xconfess).
                  </li>
                </ul>
              </div>

              <div className="p-4 border-2 border-px-hairline bg-px-bg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                  <h4 className="font-mono text-sm font-bold text-px-ink">
                    Full Stack Web Development Intern &bull; Ardent Software Services
                  </h4>
                  <span className="font-mono text-xs text-px-muted">
                    Jun 2025 — Aug 2025
                  </span>
                </div>
                <ul className="text-xs text-px-muted space-y-1.5 list-disc list-inside leading-relaxed">
                  <li>
                    Completed a 6-week full-stack internship on the MERN stack with official completion certificate.
                  </li>
                  <li>
                    Built an Advanced Hotel Management System (MongoDB, Express, React, Node.js) with REST APIs, authentication, room booking, and admin dashboard (Live: grand-azure.onrender.com).
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Education */}
          <div className="mb-7">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-px-muted font-bold mb-3">
              <GraduationCap className="w-4 h-4 text-px-accent" />
              <span>Education</span>
            </div>
            <div className="p-4 border-2 border-px-hairline bg-px-bg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-mono text-sm font-bold text-px-ink">
                  Bachelor of Computer Applications (BCA)
                </h4>
                <p className="text-xs text-px-muted mt-0.5">
                  Dr. B. C. Roy Engineering College, Durgapur, India
                </p>
              </div>
              <span className="font-mono text-xs text-px-muted">2023 — 2027</span>
            </div>
          </div>

          {/* Certifications & Achievements */}
          <div className="mb-7">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-px-muted font-bold mb-3">
              <Award className="w-4 h-4 text-px-accent" />
              <span>Certifications &amp; Achievements</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  title: "MLH Midnight Hackathon — Top 50",
                  desc: "Placed in top 50 in global AI track with ProofLend (Zero-Knowledge conversational AI).",
                },
                {
                  title: "Machine Learning Specialization",
                  desc: "DeepLearning.AI & Stanford Online (Supervised, Advanced, Unsupervised & RL), Sept 2026.",
                },
                {
                  title: "Google Cloud Gen AI Academy APAC 2026",
                  desc: "Cohort 3 (Hack2Skill): Deployed AI data agent using ADK, Gemini, BigQuery MCP, Cloud Run.",
                },
                {
                  title: "Workshop Lead & Google Build with AI",
                  desc: "Led virtual workshop on AI integration with 50+ participants; Build with AI Bootcamp Kolkata.",
                },
              ].map((cert) => (
                <div key={cert.title} className="p-3.5 border-2 border-px-hairline bg-px-bg">
                  <span className="font-mono text-xs font-bold text-px-ink block mb-1">
                    {cert.title}
                  </span>
                  <span className="text-[11px] text-px-muted leading-relaxed block">
                    {cert.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Skills */}
          <div className="mb-7">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-px-muted font-bold mb-3">
              <Code2 className="w-4 h-4 text-px-accent" />
              <span>Technical Skills</span>
            </div>
            <div className="space-y-3 font-mono">
              {[
                {
                  group: "Languages",
                  items: ["Python", "JavaScript", "TypeScript", "Rust (basic)", "SQL", "HTML/CSS"],
                },
                {
                  group: "AI / Agent Stack",
                  items: ["LLMs", "Gemini", "RAG", "ChromaDB", "ADK", "MCP", "ElevenLabs", "Groq", "Llama 3"],
                },
                {
                  group: "Frameworks & Tools",
                  items: [
                    "React",
                    "Next.js",
                    "Node.js",
                    "Express",
                    "FastAPI",
                    "REST APIs",
                    "MongoDB",
                    "SQLite",
                    "Docker",
                    "Google Cloud",
                    "Selenium",
                    "Git & GitHub",
                    "WSL2/Linux",
                  ],
                },
              ].map((row) => (
                <div key={row.group}>
                  <span className="text-[10px] uppercase tracking-wider text-px-muted block mb-1.5">
                    {row.group}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {row.items.map((s) => (
                      <span
                        key={s}
                        className="text-[11px] bg-px-bg px-2.5 py-0.5 border border-px-border text-px-ink"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t-2 border-px-hairline">
            <span className="font-mono text-xs text-px-muted">
              Open to internships &amp; remote roles.
            </span>
            <div className="flex items-center gap-3">
              <a
                href="https://github.com/codewithzubair07"
                target="_blank"
                rel="noopener noreferrer"
                className="px-btn inline-flex items-center gap-2 px-4 py-2 bg-px-surface text-px-ink font-mono text-xs font-bold uppercase"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>GitHub</span>
              </a>
              <a
                href="mailto:qjuber066@gmail.com?subject=Opportunity%20Discussion%20with%20Md%20Juber%20Quraishi"
                className="px-btn inline-flex items-center gap-2 px-4 py-2 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Contact Juber</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResumeModal;
