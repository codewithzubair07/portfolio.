import React, { useState } from "react";
import {
  ArrowUpRight,
  X,
  MapPin,
  BadgeCheck,
  Copy,
  Check,
  GitPullRequest,
  Code2,
  Trophy,
  Layers,
  RotateCw,
  Download,
  GraduationCap,
  Award,
  ShieldCheck,
} from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface MilestoneItem {
  id: string;
  code: string;
  title: string;
  tag: string;
  accent: string;
  detail: string;
}

const MILESTONES: MilestoneItem[] = [
  {
    id: "exp-1",
    code: "01",
    title: "Hotel Management Platform",
    tag: "MERN Stack / REST APIs",
    accent: "bg-px-accent",
    detail:
      "Full-stack booking, auth, and admin telemetry system engineered during the Ardent Software Services MERN internship (live at grand-azure.onrender.com).",
  },
  {
    id: "exp-2",
    code: "02",
    title: "Google Cloud Gen AI Agent",
    tag: "ADK & BigQuery MCP",
    accent: "bg-px-blue",
    detail:
      "Built and deployed during Google Cloud Gen AI Academy APAC 2026 Cohort 3 using ADK, Gemini, BigQuery MCP, and serverless Cloud Run containers.",
  },
  {
    id: "exp-3",
    code: "03",
    title: "Rust Mutation Fuzzing",
    tag: "vero-audit-guard",
    accent: "bg-px-ok",
    detail:
      "Integrated property-based mutation fuzz testing into CI verification pipelines to catch silent arithmetic and state-transition regressions.",
  },
  {
    id: "exp-4",
    code: "04",
    title: "WebSocket Auth Hardening",
    tag: "Xconfess Rate Limiting",
    accent: "bg-px-amber",
    detail:
      "Secured socket upgrade handshakes against replay vectors, eliminated reconnect leaks, and normalized rate limits under burst load.",
  },
  {
    id: "exp-5",
    code: "05",
    title: "Midnight ZK Contract",
    tag: "Compact Smart Contracts",
    accent: "bg-px-accent",
    detail:
      "Privacy-preserving eligibility verification engine built with Compact zero-knowledge contracts; placed Top 50 in the global MLH Midnight AI track.",
  },
  {
    id: "exp-6",
    code: "06",
    title: "AI Integration Workshop",
    tag: "50+ Participants Lead",
    accent: "bg-px-blue",
    detail:
      "Led hands-on AI agent and API integration sessions for 50+ student developers following Google Build with AI Bootcamp Kolkata.",
  },
];

const ID_STATS = [
  { icon: GitPullRequest, value: "168+", label: "Merged PRs" },
  { icon: Code2, value: "102", label: "Public Repos" },
  { icon: Trophy, value: "Top 50", label: "MLH Midnight" },
  { icon: Layers, value: "₹50K+", label: "OSS Bounties" },
];

const VERIFIED_CREDENTIALS = [
  {
    label: "Dr. B. C. Roy Engineering College",
    meta: "BCA • 2023 — 2027",
  },
  {
    label: "Google Cloud Gen AI APAC '26",
    meta: "Cohort 3 • ADK & BigQuery MCP",
  },
  {
    label: "Stanford & DeepLearning.AI",
    meta: "Machine Learning Specialization",
  },
  {
    label: "Ardent Software Services",
    meta: "Full-Stack MERN Intern '25",
  },
];

export const Explorations: React.FC = () => {
  const [activeMilestone, setActiveMilestone] = useState<MilestoneItem | null>(null);
  const [photoMissing, setPhotoMissing] = useState<boolean>(false);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [savedCard, setSavedCard] = useState<boolean>(false);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });

  const copyEmail = () => {
    pixelAudio.blip(640);
    navigator.clipboard?.writeText("qjuber066@gmail.com").catch(() => {});
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const downloadVCard = () => {
    pixelAudio.ship();
    const vcf = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:Md Juber Quraishi",
      "N:Quraishi;Md Juber;;;",
      "TITLE:Software & AI Engineer",
      "ORG:JUBER_DEV // Open Source",
      "TEL;TYPE=CELL:+918637069862",
      "EMAIL;TYPE=INTERNET:qjuber066@gmail.com",
      "URL:https://juberquraishi.dev",
      "ADR;TYPE=HOME:;;Durgapur;West Bengal;;India",
      "NOTE:168+ Merged OSS PRs | Autonomous AI Agents, RAG & Full-Stack",
      "END:VCARD",
    ].join("\r\n");
    const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Md_Juber_Quraishi.vcf";
    a.click();
    URL.revokeObjectURL(url);
    setSavedCard(true);
    window.setTimeout(() => setSavedCard(false), 2000);
  };

  const toggleFlip = () => {
    pixelAudio.blip(flipped ? 480 : 620);
    setFlipped((f) => !f);
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 6,
      ry: (x - 0.5) * 6,
      gx: x * 100,
      gy: y * 100,
      active: true,
    });
  };

  const resetCardTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });
  };

  return (
    <section
      id="explorations"
      className="scroll-mt-16 py-16 md:py-24 border-b-2 border-px-border bg-px-bg bg-pixel-dots"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 pb-8 border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-ink text-px-bg">
                06
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                Identity &amp; Track Record
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              Developer ID &amp; Milestones
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-xl leading-relaxed">
              Verified engineering credential, live impact telemetry, and production build history.
            </p>
          </div>
          <a
            href="https://github.com/codewithzubair07"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => pixelAudio.tick()}
            className="px-btn self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-px-surface text-px-ink font-mono text-xs font-bold uppercase tracking-wider"
          >
            <span>Explore GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Physical Smart-Badge ID Card (3D Tilt + Flippable) */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {/* Realistic Lanyard Strap + Metal Rivet Clip */}
            <div className="flex flex-col items-center select-none" aria-hidden="true">
              <div className="w-6 h-4 bg-px-ink border-x-2 border-px-border" />
              <div className="w-12 h-3 bg-px-alt border-2 border-px-border flex items-center justify-center shadow-px-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-px-ink" />
              </div>
              <div className="w-3 h-2 bg-px-border" />
            </div>

            <div
              onMouseMove={handleCardMouseMove}
              onMouseLeave={resetCardTilt}
              className="w-full px-perspective"
            >
              <div
                style={{
                  transform: tilt.active
                    ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                    : undefined,
                  transition: tilt.active ? "transform 90ms ease-out" : "transform 320ms ease-out",
                }}
              >
                <div className={`px-flip-inner ${flipped ? "is-flipped" : ""}`}>
                  {/* ==================== FRONT FACE ==================== */}
                  <div
                    className={`px-box px-flip-face flex flex-col overflow-hidden ${
                      flipped ? "pointer-events-none" : ""
                    }`}
                  >
                    {/* Dynamic Gloss Specular Glare */}
                    <div
                      className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
                      style={{
                        opacity: tilt.active ? 1 : 0,
                        background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.16), transparent 55%)`,
                      }}
                    />

                    {/* Pass Top Accent Strip + Die-Cut Lanyard Slot */}
                    <div className="relative bg-px-ink text-px-bg px-4 py-2.5 border-b-2 border-px-border flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-[9px] tracking-[0.22em] text-px-accent font-bold uppercase">
                          JUBER_DEV // ENGINEER PASS
                        </div>
                        <div className="font-mono text-[11px] font-bold tracking-wider">
                          ID NO: JQ-2026-07
                        </div>
                      </div>

                      {/* Punch Slot */}
                      <div
                        className="hidden sm:block w-10 h-2.5 rounded-full border border-px-bg/40 bg-px-bg/15"
                        aria-hidden="true"
                      />

                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-px-bg/30 bg-px-bg/10 font-mono text-[10px] font-bold text-px-ok uppercase">
                        <span className="w-1.5 h-1.5 bg-px-ok inline-block animate-cursor-blink" />
                        HIREABLE
                      </span>
                    </div>

                    <div className="p-5 space-y-4">
                      {/* Portrait + Gold EMV Chip + Identity */}
                      <div className="flex items-start gap-4">
                        <div className="relative w-24 h-28 sm:w-28 sm:h-32 shrink-0 border-2 border-px-border bg-px-alt shadow-px-sm overflow-hidden">
                          {!photoMissing ? (
                            <img
                              src="/images/profile-id.jpg"
                              alt="Md Juber Quraishi"
                              onError={() => setPhotoMissing(true)}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-px-surface">
                              <span className="font-display font-bold text-2xl text-px-ink">
                                JQ
                              </span>
                              <span className="font-mono text-[8px] uppercase text-px-muted mt-1 leading-tight">
                                Photo Ready
                              </span>
                            </div>
                          )}
                          {/* Corner Registration Marks */}
                          <span className="absolute top-1 left-1 w-2 h-2 border-t-2 border-l-2 border-px-accent" />
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 bg-px-ink text-px-bg font-mono text-[8px] font-bold uppercase">
                            2026
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          {/* EMV Chip + Contactless NFC + Flip Trigger Row */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              {/* Gold Smart Chip */}
                              <svg
                                viewBox="0 0 32 24"
                                className="w-8 h-6 border border-px-border shadow-px-sm shrink-0"
                                aria-label="Smart ID chip"
                              >
                                <rect width="32" height="24" fill="#d4a024" />
                                <path
                                  d="M0 8h10M0 16h10M22 8h10M22 16h10M11 0v24M21 0v24M11 8h10M11 16h10"
                                  stroke="#7a580b"
                                  strokeWidth="1.2"
                                  fill="none"
                                />
                              </svg>

                              {/* NFC Contactless Symbol */}
                              <svg
                                viewBox="0 0 20 20"
                                className="w-4 h-4 text-px-muted"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                aria-hidden="true"
                              >
                                <path d="M5 14a7 7 0 0 0 0-8" />
                                <path d="M9 16a11 11 0 0 0 0-12" />
                                <path d="M13 18a15 15 0 0 0 0-16" />
                              </svg>
                            </div>

                            <button
                              type="button"
                              onClick={toggleFlip}
                              title="Flip ID card to view credentials & save vCard"
                              className="inline-flex items-center gap-1 px-2 py-0.5 border border-px-border bg-px-alt hover:bg-px-ink hover:text-px-bg font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors"
                            >
                              <RotateCw className="w-3 h-3" />
                              <span>Flip</span>
                            </button>
                          </div>

                          <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-px-accent">
                            <BadgeCheck className="w-3.5 h-3.5" />
                            <span>Software &amp; AI Engineer</span>
                          </div>
                          <h3 className="font-display font-bold text-xl sm:text-2xl text-px-ink uppercase leading-tight mt-0.5">
                            Md Juber
                            <span className="block">Quraishi</span>
                          </h3>
                          <div className="inline-flex items-center gap-1 font-mono text-[11px] text-px-muted mt-1">
                            <MapPin className="w-3 h-3 text-px-accent shrink-0" />
                            <span>Durgapur, IN &bull; BCREC &apos;27</span>
                          </div>
                        </div>
                      </div>

                      {/* Compelling Elevator Hook */}
                      <div className="p-3 border-2 border-px-border bg-px-alt/70 border-l-4 border-l-px-accent">
                        <p className="text-xs sm:text-[13px] text-px-ink font-medium leading-relaxed">
                          I build AI agents that stay running 24/7, sub-3s voice &amp; RAG systems, and battle-tested PRs trusted across 102 open-source repos.
                        </p>
                      </div>

                      {/* Real Stats Matrix */}
                      <div className="grid grid-cols-2 border-2 border-px-border bg-px-bg">
                        {ID_STATS.map((stat, idx) => {
                          const Icon = stat.icon;
                          return (
                            <div
                              key={stat.label}
                              className={`p-2.5 sm:p-3 ${idx % 2 === 1 ? "border-l-2 border-px-border" : ""} ${
                                idx >= 2 ? "border-t-2 border-px-border" : ""
                              }`}
                            >
                              <div className="flex items-center justify-between text-px-muted mb-0.5">
                                <span className="font-mono text-[10px] uppercase tracking-wider">
                                  {stat.label}
                                </span>
                                <Icon className="w-3.5 h-3.5 text-px-accent" />
                              </div>
                              <div className="font-display font-bold text-lg sm:text-xl text-px-ink tabular-nums">
                                {stat.value}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={copyEmail}
                          className="px-btn flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-px-accent text-px-accent-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
                        >
                          {copiedEmail ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Email</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={downloadVCard}
                          title="Download contact card (.vcf)"
                          className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
                        >
                          {savedCard ? (
                            <Check className="w-3.5 h-3.5 text-px-ok" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>{savedCard ? "Saved" : "vCard"}</span>
                        </button>

                        <a
                          href="https://www.linkedin.com/in/juber-quraishi-362215319"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => pixelAudio.tick()}
                          className="px-btn inline-flex items-center gap-1 px-3 py-2 bg-px-surface text-px-ink font-mono text-[11px] font-bold uppercase"
                        >
                          <span>IN</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      {/* Machine Readable Strip + Barcode */}
                      <div className="pt-2 border-t border-px-hairline space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="px-barcode h-3.5 flex-1" aria-hidden="true" />
                          <span className="font-mono text-[9px] font-bold tracking-widest text-px-muted shrink-0">
                            ISSUED 2026 &bull; IND
                          </span>
                        </div>
                        <div className="font-mono text-[9px] tracking-[0.14em] text-px-muted/80 truncate select-none">
                          ID&lt;IND&lt;QURAISHI&lt;&lt;MD&lt;JUBER&lt;&lt;&lt;AI&lt;FULLSTACK&lt;168PR
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ==================== BACK FACE ==================== */}
                  <div
                    className={`px-box px-flip-face px-flip-back flex flex-col overflow-hidden ${
                      !flipped ? "pointer-events-none" : ""
                    }`}
                  >
                    {/* Magnetic Stripe */}
                    <div className="bg-px-ink text-px-bg px-4 py-3 border-b-2 border-px-border flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold tracking-[0.18em] uppercase truncate">
                        AUTHORIZED // AI AGENTS &bull; RAG &bull; OSS
                      </span>
                      <button
                        type="button"
                        onClick={toggleFlip}
                        className="inline-flex items-center gap-1 px-2 py-0.5 border border-px-bg/40 bg-px-bg/15 hover:bg-px-accent hover:text-px-accent-ink font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors shrink-0"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>Front</span>
                      </button>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-px-accent">
                          <GraduationCap className="w-4 h-4" />
                          <span>Verified Credentials &amp; Training</span>
                        </div>

                        <div className="space-y-2">
                          {VERIFIED_CREDENTIALS.map((cred) => (
                            <div
                              key={cred.label}
                              className="p-2.5 border border-px-border bg-px-bg flex items-start justify-between gap-2"
                            >
                              <div>
                                <div className="font-mono text-xs font-bold text-px-ink">
                                  {cred.label}
                                </div>
                                <div className="font-mono text-[10px] text-px-muted mt-0.5">
                                  {cred.meta}
                                </div>
                              </div>
                              <Award className="w-3.5 h-3.5 text-px-accent shrink-0 mt-0.5" />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Signature & Direct Contact Block */}
                      <div className="space-y-3 pt-2 border-t-2 border-px-hairline">
                        <div className="p-2.5 border border-px-border bg-px-alt flex items-center justify-between gap-3">
                          <div>
                            <div className="font-mono text-[9px] uppercase text-px-muted">
                              Authorized Signature
                            </div>
                            <div className="font-grotesk italic font-bold text-base text-px-ink tracking-tight">
                              Md Juber Quraishi
                            </div>
                          </div>
                          <div className="inline-flex items-center gap-1 px-2 py-1 border border-px-border bg-px-surface font-mono text-[10px] font-bold text-px-ok uppercase">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Verified</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={downloadVCard}
                            className="px-btn flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-px-accent text-px-accent-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
                          >
                            {savedCard ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>{savedCard ? "Contact Saved (.vcf)" : "Save Contact (.vcf)"}</span>
                          </button>
                          <a
                            href="tel:+918637069862"
                            onClick={() => pixelAudio.tick()}
                            className="px-btn px-3 py-2 bg-px-surface text-px-ink font-mono text-[11px] font-bold uppercase"
                          >
                            Call
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Engineering Milestones Index */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MILESTONES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  pixelAudio.blip(540);
                  setActiveMilestone(item);
                }}
                className="px-box-sm text-left group hover:-translate-y-0.5 transition-transform cursor-pointer flex flex-col justify-between overflow-hidden"
              >
                <div className={`h-1 w-full ${item.accent}`} />
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 border border-px-border bg-px-alt text-px-accent">
                        ARCHIVE #{item.code}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-px-muted group-hover:text-px-accent transition-colors" />
                    </div>
                    <h3 className="font-display font-bold text-lg text-px-ink group-hover:text-px-accent transition-colors mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-px-muted leading-relaxed line-clamp-3">
                      {item.detail}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-px-hairline font-mono text-[11px] font-semibold text-px-ink">
                    {item.tag}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Milestone Inspection Modal */}
      {activeMilestone && (
        <div
          onClick={() => setActiveMilestone(null)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="px-box w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-xs font-bold">
              <span>ARCHIVE_{activeMilestone.code}.LOG</span>
              <button
                type="button"
                onClick={() => setActiveMilestone(null)}
                className="p-1 border border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
                aria-label="Close milestone"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6">
              <div className="font-mono text-xs text-px-accent font-bold mb-2">
                {activeMilestone.tag}
              </div>
              <h3 className="font-display font-bold text-2xl text-px-ink mb-3">
                {activeMilestone.title}
              </h3>
              <p className="text-sm text-px-muted leading-relaxed mb-6">
                {activeMilestone.detail}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveMilestone(null)}
                  className="px-btn px-4 py-2 bg-px-ink text-px-bg font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Explorations;
