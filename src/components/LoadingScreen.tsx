import React, { useState, useEffect } from "react";
import { pixelAudio } from "../utils/pixelAudio";

interface LoadingScreenProps {
  onComplete: () => void;
}

const BOOT_STEPS = [
  "MOUNT /DEV/PORTFOLIO",
  "LOAD PIXEL_SPRITES.SVG",
  "INIT AGENTS & RAG",
  "READY TO SHIP",
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);

  const triggerExit = React.useCallback(() => {
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 320);
  }, [onComplete]);

  useEffect(() => {
    const duration = 1250;
    let start: number | null = null;
    let rafId = 0;
    let doneTimer: number | null = null;

    const tick = (ts: number) => {
      if (start === null) start = ts;
      const pct = Math.min(((ts - start) / duration) * 100, 100);
      // Quantize progress to crisp 4% steps for authentic retro feel
      setProgress(Math.min(100, Math.floor(pct / 4) * 4));

      if (pct < 100) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        doneTimer = window.setTimeout(triggerExit, 200);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        triggerExit();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [triggerExit]);

  const stepIndex = Math.min(
    BOOT_STEPS.length - 1,
    Math.floor((progress / 100) * BOOT_STEPS.length)
  );

  return (
    <div
      className={`px-loader-overlay flex flex-col justify-between p-5 sm:p-10 select-none ${
        exiting ? "is-exiting" : ""
      }`}
      role="status"
      aria-label="Loading portfolio"
    >
      {/* Top Status Strip */}
      <div className="flex items-center justify-between font-mono text-xs text-px-muted">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-px-accent border border-px-border inline-block" />
          <span className="font-bold text-px-ink tracking-wider">
            JQ_BOOT // v2.6
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            pixelAudio.chime();
            triggerExit();
          }}
          className="px-2.5 py-1 border-2 border-px-border bg-px-surface hover:bg-px-alt text-px-ink font-bold text-[11px] shadow-px-sm cursor-pointer"
        >
          SKIP [ESC]
        </button>
      </div>

      {/* Center Minimal Pixel Boot Box */}
      <div className="w-full max-w-md mx-auto">
        <div className="px-box overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b-2 border-px-border bg-px-alt font-mono text-[11px] font-bold">
            <span className="text-px-ink">BOOT_SEQUENCE.SYS</span>
            <span className="text-px-accent">{String(progress).padStart(3, "0")}%</span>
          </div>

          <div className="p-6 sm:p-7 flex flex-col items-center text-center">
            {/* Crisp SVG Pixel Diskette / Chip Sprite */}
            <svg
              viewBox="0 0 16 16"
              shapeRendering="crispEdges"
              className="w-14 h-14 mb-5 pixelated px-sprite-hop"
              aria-hidden="true"
            >
              <rect x="2" y="1" width="11" height="14" fill="var(--px-border)" />
              <rect x="3" y="2" width="9" height="12" fill="var(--px-surface)" />
              <rect x="5" y="2" width="6" height="4" fill="var(--px-ink)" />
              <rect x="8" y="3" width="2" height="2" fill="var(--px-surface)" />
              <rect x="4" y="8" width="8" height="5" fill="var(--px-accent)" />
              <rect x="5" y="9" width="6" height="1" fill="var(--px-accent-ink)" />
              <rect x="5" y="11" width="4" height="1" fill="var(--px-accent-ink)" />
            </svg>

            <div className="font-display font-bold text-xl sm:text-2xl text-px-ink uppercase tracking-tight mb-1">
              MD JUBER QURAISHI
            </div>

            <div className="font-mono text-xs text-px-muted mb-5 h-4">
              &gt; {BOOT_STEPS[stepIndex]}
              <span className="inline-block w-2 h-3 bg-px-accent ml-1 align-middle animate-cursor-blink" />
            </div>

            {/* Chunky Pixel Stepped Progress Bar */}
            <div className="px-loader-track w-full h-6">
              <div
                className="px-loader-segments"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Metadata */}
      <div className="flex items-center justify-between font-mono text-[11px] text-px-muted">
        <span>MEM: 640K OK</span>
        <span>DURGAPUR, IN</span>
      </div>
    </div>
  );
};

export default LoadingScreen;
