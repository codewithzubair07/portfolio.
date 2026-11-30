import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X, ArrowRight, Terminal, Moon, Sun, Volume2, FileText } from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  soundOn: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenResume: () => void;
}

interface ActionItem {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  isDark,
  soundOn,
  onToggleTheme,
  onToggleSound,
  onOpenResume,
}) => {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const jump = (id: string) => {
    pixelAudio.blip(560);
    onClose();
    if (id === "hero") {
      if (location.pathname !== "/") navigate("/");
      else window.scrollTo({ top: 0, behavior: "smooth" });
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

  const actions: ActionItem[] = [
    { id: "work", label: "Jump to Selected Projects", category: "NAV", shortcut: "01", run: () => jump("work") },
    { id: "opensource", label: "Jump to Open Source (168 PRs)", category: "NAV", shortcut: "02", run: () => jump("opensource") },
    { id: "skills", label: "Jump to Technical Stack", category: "NAV", shortcut: "03", run: () => jump("skills") },
    { id: "journal", label: "Jump to Writing & Insights", category: "NAV", shortcut: "04", run: () => jump("journal") },
    { id: "vlogs", label: "Jump to Engineering Vlogs", category: "NAV", shortcut: "05", run: () => jump("vlogs") },
    { id: "explorations", label: "Jump to Pixel Lab & Archive", category: "NAV", shortcut: "06", run: () => jump("explorations") },
    { id: "contact", label: "Jump to Contact / Footer", category: "NAV", shortcut: "07", run: () => jump("contact") },
    {
      id: "cv",
      label: "Open Curriculum Vitae (Resume)",
      category: "ACTION",
      run: () => {
        onClose();
        onOpenResume();
      },
    },
    {
      id: "theme",
      label: isDark ? "Switch to Archival Paper Theme" : "Switch to Charcoal Board Theme",
      category: "PREFS",
      run: () => {
        onToggleTheme();
        onClose();
      },
    },
    {
      id: "sfx",
      label: soundOn ? "Disable 8-bit Click Audio" : "Enable 8-bit Click Audio",
      category: "PREFS",
      run: () => {
        onToggleSound();
        onClose();
      },
    },
    {
      id: "gh",
      label: "Open GitHub (@codewithzubair07)",
      category: "LINK",
      run: () => {
        window.open("https://github.com/codewithzubair07", "_blank", "noopener,noreferrer");
        onClose();
      },
    },
  ];

  const filtered = actions.filter(
    (a) =>
      a.label.toLowerCase().includes(query.toLowerCase()) ||
      a.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-20 sm:pt-28 px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="px-box w-full max-w-lg overflow-hidden"
      >
        <div className="flex items-center justify-between px-3 py-2 border-b-2 border-px-border bg-px-alt font-mono text-[11px] font-bold">
          <span className="flex items-center gap-2 text-px-ink">
            <Terminal className="w-3.5 h-3.5 text-px-accent" />
            QUICK_LAUNCHER.SYS
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-px-muted hover:text-px-ink cursor-pointer"
            aria-label="Close launcher"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b-2 border-px-border bg-px-surface flex items-center gap-2">
          <span className="font-mono font-bold text-px-accent">&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && filtered[0]) filtered[0].run();
            }}
            placeholder="Filter sections, resume, theme..."
            className="w-full bg-transparent font-mono text-sm text-px-ink placeholder:text-px-muted focus:outline-none"
          />
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-px-hairline">
          {filtered.length === 0 ? (
            <div className="p-6 text-center font-mono text-xs text-px-muted">
              No matching commands found.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.run}
                className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-px-alt transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 border border-px-border bg-px-bg text-px-muted shrink-0">
                    {item.category}
                  </span>
                  <span className="font-mono text-xs sm:text-sm text-px-ink truncate">
                    {item.label}
                  </span>
                </div>
                <span className="flex items-center gap-1.5 text-px-muted group-hover:text-px-accent shrink-0">
                  {item.id === "theme" && (isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />)}
                  {item.id === "sfx" && <Volume2 className="w-3.5 h-3.5" />}
                  {item.id === "cv" && <FileText className="w-3.5 h-3.5" />}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
