import React from "react";
import { Mail, ArrowUpRight, Copy, Check } from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

const CURRENT_YEAR = new Date().getFullYear();

const SOCIAL_LINKS = [
  { name: "GitHub", href: "https://github.com/codewithzubair07" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/juber-quraishi-362215319" },
  { name: "Email", href: "mailto:qjuber066@gmail.com" },
  { name: "Call / WA", href: "tel:+918637069862" },
];

export const Footer: React.FC = () => {
  const [copied, setCopied] = React.useState(false);

  const copyEmail = () => {
    pixelAudio.blip(640);
    navigator.clipboard?.writeText("qjuber066@gmail.com").catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <footer id="contact" className="bg-px-bg pt-16 md:pt-20 pb-10">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="px-box p-6 sm:p-10 md:p-12 text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-5 border-2 border-px-border bg-px-alt font-mono text-[11px] font-bold uppercase tracking-wider">
            <span className="w-2 h-2 bg-px-ok inline-block animate-cursor-blink" />
            <span>Available for Internships &amp; Remote Roles</span>
          </div>

          <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink uppercase tracking-tight max-w-2xl mb-4">
            Let&apos;s Build Something Useful Together
          </h2>

          <p className="text-sm sm:text-base text-px-muted max-w-md mb-8 leading-relaxed">
            Open to AI engineering internships, backend/full-stack roles, and open-source collaborations. Based in Durgapur, India.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="mailto:qjuber066@gmail.com"
              onClick={() => pixelAudio.blip(580)}
              className="px-btn inline-flex items-center gap-2.5 px-6 py-3.5 bg-px-accent text-px-accent-ink font-mono text-xs sm:text-sm font-bold uppercase tracking-wider"
            >
              <Mail className="w-4 h-4" />
              <span>qjuber066@gmail.com</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={copyEmail}
              className="px-btn inline-flex items-center gap-2 px-4 py-3.5 bg-px-surface text-px-ink font-mono text-xs font-bold uppercase cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-px-ok" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Copied" : "Copy Email"}</span>
            </button>
          </div>
        </div>

        {/* Bottom Metadata Row */}
        <div className="mt-10 pt-6 border-t-2 border-px-hairline flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-center gap-5">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-px-muted hover:text-px-accent font-semibold uppercase tracking-wider transition-colors"
              >
                [{link.name}]
              </a>
            ))}
          </div>

          <div className="text-px-muted">
            &copy; {CURRENT_YEAR} MD JUBER QURAISHI
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
