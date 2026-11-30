import React, { useState, useEffect, useRef } from "react";
import { pixelAudio } from "../utils/pixelAudio";

type WorkbenchMode = "code" | "coffee" | "pet" | "ship";

interface PixelWorkbenchProps {
  isDark: boolean;
  onSeeWorks?: () => void;
  onReachOut?: () => void;
}

const QUICK_OUTPUTS: Record<string, string[]> = {
  whoami: [
    "md juber quraishi — software & ai engineer",
    "durgapur, in  // open to full-stack & ai roles",
  ],
  stack: [
    "ai: gemini, rag, chromadb, groq, adk/mcp",
    "web: react, ts, fastapi, node, docker, rust",
  ],
  prs: [
    "168+ merged prs across 102 public repos",
    "₹50,000+ bounties (drips wave & gssoc '26)",
  ],
  help: [
    "cmds: whoami, stack, prs, coffee, ping, clear",
  ],
};

export const PixelWorkbench: React.FC<PixelWorkbenchProps> = ({
  isDark,
  onSeeWorks,
  onReachOut,
}) => {
  const [mode, setMode] = useState<WorkbenchMode>("code");
  const [frame, setFrame] = useState<number>(0);
  const [petCount, setPetCount] = useState<number>(0);
  const [istTime, setIstTime] = useState<string>("");
  const [cmdInput, setCmdInput] = useState<string>("");
  const [terminalLines, setTerminalLines] = useState<string[]>([
    "$ particle --status",
    "daemon active • 2.78s latency • all systems go",
  ]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // 2 FPS crisp pixel animation clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % 8);
    }, 450);
    return () => window.clearInterval(id);
  }, []);

  // Live IST clock for Durgapur
  useEffect(() => {
    const updateClock = () => {
      try {
        const now = new Date();
        const formatted = now.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
        setIstTime(`${formatted} IST`);
      } catch {
        setIstTime("IST LIVE");
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(id);
  }, []);

  const handleModeChange = (next: WorkbenchMode) => {
    setMode(next);
    if (next === "pet") {
      pixelAudio.purr();
      setPetCount((c) => c + 1);
      setTerminalLines(["$ pet --cat", `cat purred gently (x${petCount + 1})`]);
    } else if (next === "coffee") {
      pixelAudio.brew();
      setTerminalLines(["$ brew --espresso", "caffeine buffer reloaded • ready to build"]);
    } else if (next === "ship") {
      pixelAudio.ship();
      setTerminalLines(["$ git push origin main", "build #168 passed • deploying to prod"]);
    } else {
      pixelAudio.tick();
      setTerminalLines(["$ particle --status", "daemon active • 2.78s latency • all systems go"]);
    }
  };

  const runCommand = (raw: string) => {
    const clean = raw.trim().toLowerCase();
    if (!clean) return;

    if (clean === "clear") {
      pixelAudio.tick();
      setTerminalLines([]);
    } else if (clean === "projects" || clean === "work") {
      pixelAudio.blip(540);
      setTerminalLines([`$ ${clean}`, "scrolling to selected works..."]);
      onSeeWorks?.();
    } else if (clean === "contact" || clean === "hire") {
      pixelAudio.blip(540);
      setTerminalLines([`$ ${clean}`, "opening contact channels..."]);
      onReachOut?.();
    } else if (clean === "coffee") {
      handleModeChange("coffee");
    } else if (clean === "pet") {
      handleModeChange("pet");
    } else if (clean === "ship") {
      handleModeChange("ship");
    } else if (clean === "ping") {
      pixelAudio.blip(580);
      setTerminalLines(["$ ping durgapur.dev", "64 bytes: time=14ms • available for work"]);
    } else if (QUICK_OUTPUTS[clean]) {
      pixelAudio.tick();
      setTerminalLines([`$ ${clean}`, ...QUICK_OUTPUTS[clean]]);
    } else {
      pixelAudio.error();
      setTerminalLines([`$ ${clean}`, `unknown cmd '${clean}'. try 'help'`]);
    }
    setCmdInput("");
  };

  const steamOffset = frame % 2;
  const catBounce = mode === "pet" ? frame % 2 : 0;
  const catBlink = frame === 7;
  const rocketY = mode === "ship" ? 21 - (frame % 6) : 20;

  return (
    <div className="px-box w-full overflow-hidden">
      {/* Window Title Bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b-2 border-px-border bg-px-alt select-none">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 bg-px-accent border border-px-border inline-block" />
            <span className="w-2.5 h-2.5 bg-px-amber border border-px-border inline-block" />
            <span className="w-2.5 h-2.5 bg-px-ok border border-px-border inline-block" />
          </div>
          <span className="font-mono text-[11px] font-bold tracking-wider text-px-ink">
            DESK_COMPANION.PX
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-px-muted">
          <span className="hidden sm:inline">{istTime}</span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-px-border bg-px-surface text-px-ok font-bold">
            <span className="w-1.5 h-1.5 bg-px-ok inline-block animate-cursor-blink" />
            IDLE
          </span>
        </div>
      </div>

      {/* Crisp Pixel SVG Diorama */}
      <div className="relative bg-px-bg p-3 sm:p-4 border-b-2 border-px-border">
        <svg
          viewBox="0 0 64 38"
          shapeRendering="crispEdges"
          className="w-full h-auto border-2 border-px-border bg-px-surface pixelated block"
          role="img"
          aria-label="Interactive pixel workbench showing monitor, coffee cup, plant, and desk cat"
        >
          {/* Subtle grid backdrop floor & wall */}
          <rect x="0" y="0" width="64" height="29" fill={isDark ? "#181a1e" : "#fbf9f4"} />
          <rect x="0" y="29" width="64" height="9" fill={isDark ? "#21242b" : "#ebe6dc"} />

          {/* Wall window (left) */}
          <rect x="3" y="3" width="13" height="12" fill={isDark ? "#0d111a" : "#dbeafe"} />
          <rect x="3" y="3" width="13" height="1" fill="var(--px-border)" />
          <rect x="3" y="14" width="13" height="1" fill="var(--px-border)" />
          <rect x="3" y="3" width="1" height="12" fill="var(--px-border)" />
          <rect x="15" y="3" width="1" height="12" fill="var(--px-border)" />
          <rect x="9" y="4" width="1" height="10" fill="var(--px-border)" />
          {/* Sun or Moon in window */}
          {isDark ? (
            <>
              <rect x="11" y="5" width="3" height="3" fill="#ff4f3a" />
              <rect x="5" y="6" width="1" height="1" fill="#efece4" />
              <rect x="7" y="9" width="1" height="1" fill="#efece4" />
            </>
          ) : (
            <>
              <rect x="11" y="5" width="3" height="3" fill="#e03c28" />
              <rect x="5" y="11" width="3" height="1" fill="#fbf9f4" />
            </>
          )}

          {/* Hanging tiny shelf & pixel books (top right) */}
          <rect x="46" y="8" width="15" height="1" fill="var(--px-border)" />
          <rect x="47" y="3" width="2" height="5" fill="#e03c28" />
          <rect x="49" y="4" width="2" height="4" fill="#2353b8" />
          <rect x="51" y="3" width="2" height="5" fill="#c96a08" />
          {/* Little potted cactus on shelf */}
          <rect x="56" y="6" width="3" height="2" fill="#c96a08" />
          <rect x="57" y="4" width="1" height="2" fill="#1b874b" />
          <rect x="56" y="5" width="1" height="1" fill="#1b874b" />

          {/* Desk top plank */}
          <rect x="0" y="29" width="64" height="2" fill="var(--px-border)" />
          <rect x="2" y="31" width="60" height="7" fill={isDark ? "#15171c" : "#dfd9cb"} />
          <rect x="5" y="33" width="20" height="2" fill="var(--px-hairline)" />
          <rect x="39" y="33" width="20" height="2" fill="var(--px-hairline)" />

          {/* Steaming Coffee Mug (x=7..12) */}
          <rect x="7" y="24" width="5" height="5" fill={isDark ? "#efece4" : "#161615"} />
          <rect x="8" y="25" width="3" height="1" fill="#e03c28" />
          <rect x="12" y="25" width="1" height="3" fill={isDark ? "#efece4" : "#161615"} />
          {/* Steam puffs */}
          <rect x={8 + steamOffset} y={21 - (mode === "coffee" ? 1 : 0)} width="1" height="2" fill="var(--px-muted)" />
          <rect x={10 - steamOffset} y={19 - (mode === "coffee" ? 1 : 0)} width="1" height="2" fill="var(--px-muted)" />
          {mode === "coffee" && (
            <rect x={9 + steamOffset} y="16" width="1" height="2" fill="#e03c28" />
          )}

          {/* Main Monitor Frame (x=19..43, y=10..26) */}
          <rect x="28" y="26" width="6" height="2" fill="var(--px-border)" />
          <rect x="25" y="28" width="12" height="1" fill="var(--px-border)" />
          <rect x="19" y="10" width="24" height="16" fill="var(--px-border)" />
          <rect x="20" y="11" width="22" height="14" fill="#14171d" />

          {/* Monitor Screen Content based on mode */}
          {mode === "code" && (
            <>
              <rect x="22" y="13" width="5" height="1" fill="#ff4f3a" />
              <rect x="28" y="13" width="7" height="1" fill="#6b9aff" />
              <rect x="23" y="16" width="10" height="1" fill="#efece4" />
              <rect x="23" y="18" width="7" height="1" fill="#38d97c" />
              <rect x="31" y="18" width="5" height="1" fill="#efece4" />
              <rect x="22" y="21" width="4" height="1" fill="#f59e0b" />
              {frame % 2 === 0 && <rect x="27" y="21" width="2" height="2" fill="#ff4f3a" />}
            </>
          )}

          {mode === "coffee" && (
            <>
              <rect x="27" y="16" width="8" height="6" fill="#efece4" />
              <rect x="35" y="17" width="2" height="3" fill="#efece4" />
              <rect x="28" y="17" width="6" height="1" fill="#c96a08" />
              <rect x={29 + steamOffset} y="13" width="1" height="2" fill="#f59e0b" />
              <rect x={32 - steamOffset} y="13" width="1" height="2" fill="#f59e0b" />
            </>
          )}

          {mode === "pet" && (
            <>
              {/* Big pixel heart on monitor */}
              <rect x="27" y="14" width="3" height="2" fill="#ff4f3a" />
              <rect x="32" y="14" width="3" height="2" fill="#ff4f3a" />
              <rect x="26" y="16" width="10" height="3" fill="#ff4f3a" />
              <rect x="28" y="19" width="6" height="2" fill="#ff4f3a" />
              <rect x="30" y="21" width="2" height="1" fill="#ff4f3a" />
            </>
          )}

          {mode === "ship" && (
            <>
              {/* Rising pixel rocket */}
              <rect x="30" y={rocketY - 5} width="2" height="2" fill="#ff4f3a" />
              <rect x="29" y={rocketY - 3} width="4" height="4" fill="#efece4" />
              <rect x="28" y={rocketY} width="1" height="2" fill="#6b9aff" />
              <rect x="33" y={rocketY} width="1" height="2" fill="#6b9aff" />
              <rect x="30" y={rocketY + 1} width="2" height={1 + (frame % 2)} fill="#f59e0b" />
            </>
          )}

          {/* Mechanical Keyboard (x=21..39, y=27..28) */}
          <rect x="21" y="27" width="17" height="2" fill={isDark ? "#3a3e47" : "#cfc9bc"} />
          <rect x="22" y="27" width="2" height="1" fill="#e03c28" />

          {/* Pixel Desk Cat Companion (x=48..58) */}
          <g transform={`translate(0, ${-catBounce})`}>
            {/* Ears */}
            <rect x="49" y="20" width="2" height="2" fill={isDark ? "#efece4" : "#161615"} />
            <rect x="54" y="20" width="2" height="2" fill={isDark ? "#efece4" : "#161615"} />
            {/* Head + Body */}
            <rect x="49" y="22" width="7" height="4" fill={isDark ? "#efece4" : "#161615"} />
            <rect x="48" y="25" width="9" height="4" fill={isDark ? "#efece4" : "#161615"} />
            {/* Red Collar */}
            <rect x="49" y="25" width="7" height="1" fill="#e03c28" />
            {/* Tail wagging */}
            <rect x="57" y={frame % 2 === 0 ? "26" : "25"} width="2" height="2" fill={isDark ? "#efece4" : "#161615"} />
            {/* Eyes */}
            {!catBlink && (
              <>
                <rect x="50" y="23" width="1" height="1" fill="#38d97c" />
                <rect x="54" y="23" width="1" height="1" fill="#38d97c" />
              </>
            )}
          </g>

          {/* Floating pet hearts when mode === pet */}
          {mode === "pet" && (
            <>
              <rect x="51" y={15 - catBounce} width="1" height="1" fill="#ff4f3a" />
              <rect x="53" y={15 - catBounce} width="1" height="1" fill="#ff4f3a" />
              <rect x="51" y={16 - catBounce} width="3" height="1" fill="#ff4f3a" />
              <rect x="52" y={17 - catBounce} width="1" height="1" fill="#ff4f3a" />
            </>
          )}
        </svg>

        {/* Interactive Mode Switcher Strip */}
        <div className="grid grid-cols-4 gap-2 mt-3">
          {(
            [
              { id: "code", label: "CODE" },
              { id: "coffee", label: "BREW" },
              { id: "pet", label: "PET" },
              { id: "ship", label: "SHIP" },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeChange(item.id)}
                className={`px-2 py-1.5 font-mono text-[11px] font-bold tracking-wider border-2 border-px-border transition-all cursor-pointer ${
                  active
                    ? "bg-px-accent text-px-accent-ink shadow-none translate-x-[1px] translate-y-[1px]"
                    : "bg-px-surface text-px-ink hover:bg-px-alt shadow-px-sm"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Micro-Shell */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="p-3 sm:p-4 bg-px-surface font-mono text-xs cursor-text"
      >
        <div className="space-y-1 mb-2.5 min-h-[38px] text-[11px] leading-relaxed">
          {terminalLines.map((line, i) => (
            <div
              key={i}
              className={
                line.startsWith("$")
                  ? "text-px-accent font-semibold"
                  : "text-px-muted"
              }
            >
              {line}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(cmdInput);
          }}
          className="flex items-center gap-2 border-t border-px-hairline pt-2"
        >
          <span className="text-px-accent font-bold">&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            placeholder="type 'help' or tap a cmd..."
            aria-label="Interactive portfolio terminal input"
            className="flex-1 bg-transparent text-px-ink placeholder:text-px-muted/60 focus:outline-none text-xs font-mono"
          />
          <div className="hidden sm:flex items-center gap-1">
            {["whoami", "stack", "prs"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  runCommand(c);
                }}
                className="px-1.5 py-0.5 text-[10px] border border-px-hairline hover:border-px-border bg-px-alt text-px-muted hover:text-px-ink transition-colors cursor-pointer"
              >
                {c}
              </button>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
};

export default PixelWorkbench;
