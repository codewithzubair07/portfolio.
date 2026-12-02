import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sun, Moon, Volume2, VolumeX, Terminal, Menu, X } from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface NavbarProps {
  activeSection: string;
  isDark: boolean;
  soundOn: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenResume: () => void;
  onOpenPalette: () => void;
}

const NAV_LINKS = [
  { num: "01", label: "Work", id: "work" },
  { num: "02", label: "Open Source", id: "opensource" },
  { num: "03", label: "Stack", id: "skills" },
  { num: "04", label: "Writing", id: "journal" },
  { num: "05", label: "Vlogs", id: "vlogs" },
  { num: "06", label: "ID & Bio", id: "explorations" },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  isDark,
  soundOn,
  onToggleTheme,
  onToggleSound,
  onOpenResume,
  onOpenPalette,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [location.pathname]);

  const scrollTo = (id: string) => {
    pixelAudio.tick();
    setMobileOpen(false);
    if (id === "home") {
      if (location.pathname !== "/") {
        navigate("/");
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    if (location.pathname !== "/") {
      navigate("/");
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 120);
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-px-bg/95 backdrop-blur-sm border-b-2 border-px-border">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Monogram Logo */}
        <button
          type="button"
          onClick={() => scrollTo("home")}
          className="flex items-center gap-2 cursor-pointer group focus:outline-none"
          title="MD Juber Quraishi"
        >
          <span className="w-8 h-8 border-2 border-px-border bg-px-surface shadow-px-sm flex items-center justify-center font-display font-bold text-sm text-px-ink group-hover:bg-px-accent group-hover:text-px-accent-ink transition-colors">
            JQ
          </span>
          <span className="hidden sm:inline-block font-mono text-xs font-bold tracking-wider text-px-ink">
            JUBER<span className="text-px-accent">_DEV</span>
          </span>
        </button>

        {/* Center Minimal Pixel Nav */}
        <nav className="hidden md:flex items-center gap-1 font-mono text-xs">
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className={`px-3 py-1.5 transition-colors cursor-pointer border-2 ${
                  isActive
                    ? "bg-px-accent text-px-accent-ink border-px-border font-bold shadow-px-sm"
                    : "border-transparent text-px-muted hover:text-px-ink hover:bg-px-alt"
                }`}
              >
                <span className="opacity-60 mr-1">{item.num}.</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Cmd+K, Sound, Theme, Resume */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              pixelAudio.tick();
              onOpenPalette();
            }}
            title="Command Palette (Ctrl+K / Cmd+K)"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-px-border bg-px-surface hover:bg-px-alt font-mono text-[11px] font-semibold text-px-ink shadow-px-sm cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-px-accent" />
            <span>CMD</span>
            <kbd className="text-[10px] text-px-muted bg-px-alt px-1 border border-px-hairline">
              ^K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundOn ? "Mute Button SFX" : "Enable Button SFX"}
            aria-label="Toggle button click sound effects"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-px-border shadow-px-sm cursor-pointer transition-colors font-mono text-[11px] font-bold ${
              soundOn
                ? "bg-px-ok text-px-accent-ink"
                : "bg-px-surface text-px-muted hover:text-px-ink"
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundOn ? "SFX" : "MUTE"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              pixelAudio.blip(isDark ? 620 : 420);
              onToggleTheme();
            }}
            title={isDark ? "Switch to Archival Paper Mode" : "Switch to Charcoal Board Mode"}
            aria-label="Toggle color theme"
            className="p-2 border-2 border-px-border bg-px-surface text-px-ink hover:bg-px-alt shadow-px-sm cursor-pointer transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              pixelAudio.tick();
              onOpenResume();
            }}
            className="hidden sm:inline-flex px-btn px-3 py-1.5 bg-px-ink text-px-bg font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            CV
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="md:hidden p-2 border-2 border-px-border bg-px-surface text-px-ink shadow-px-sm cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t-2 border-px-border bg-px-surface px-4 py-3 flex flex-col gap-1.5 font-mono text-xs">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className="text-left px-3 py-2 border border-px-hairline hover:border-px-border hover:bg-px-alt text-px-ink font-semibold cursor-pointer"
            >
              {item.num}. {item.label}
            </button>
          ))}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenResume();
              }}
              className="flex-1 py-2 border-2 border-px-border bg-px-ink text-px-bg font-bold uppercase cursor-pointer"
            >
              View CV
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenPalette();
              }}
              className="flex-1 py-2 border-2 border-px-border bg-px-alt text-px-ink font-bold uppercase cursor-pointer"
            >
              Command
            </button>
          </div>
        </div>
      )}

      {/* Pixel Scroll Progress Track */}
      <div className="h-[3px] w-full bg-px-hairline overflow-hidden">
        <div
          className="h-full bg-px-accent transition-[width] duration-75 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
    </header>
  );
};

export default Navbar;
