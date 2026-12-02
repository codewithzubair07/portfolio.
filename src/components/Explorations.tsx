import React, { useState, useEffect, useCallback } from "react";
import { Play, Pause, StepForward, Trash2, Sparkles, ArrowUpRight, X } from "lucide-react";
import { pixelAudio } from "../utils/pixelAudio";

interface MilestoneItem {
  id: string;
  code: string;
  title: string;
  tag: string;
  detail: string;
}

const MILESTONES: MilestoneItem[] = [
  {
    id: "exp-1",
    code: "01",
    title: "Hotel Management Platform",
    tag: "MERN Stack / REST APIs",
    detail:
      "Full-stack booking, auth, and admin telemetry system engineered during the Ardent Software Services MERN internship (live at grand-azure.onrender.com).",
  },
  {
    id: "exp-2",
    code: "02",
    title: "Google Cloud Gen AI Agent",
    tag: "ADK & BigQuery MCP",
    detail:
      "Built and deployed during Google Cloud Gen AI Academy APAC 2026 Cohort 3 using ADK, Gemini, BigQuery MCP, and serverless Cloud Run containers.",
  },
  {
    id: "exp-3",
    code: "03",
    title: "Rust Mutation Fuzzing",
    tag: "vero-audit-guard",
    detail:
      "Integrated property-based mutation fuzz testing into CI verification pipelines to catch silent arithmetic and state-transition regressions.",
  },
  {
    id: "exp-4",
    code: "04",
    title: "WebSocket Auth Hardening",
    tag: "Xconfess Rate Limiting",
    detail:
      "Secured socket upgrade handshakes against replay vectors, eliminated reconnect leaks, and normalized rate limits under burst load.",
  },
  {
    id: "exp-5",
    code: "05",
    title: "Midnight ZK Contract",
    tag: "Compact Smart Contracts",
    detail:
      "Privacy-preserving eligibility verification engine built with Compact zero-knowledge contracts; placed Top 50 in the global MLH Midnight AI track.",
  },
  {
    id: "exp-6",
    code: "06",
    title: "AI Integration Workshop",
    tag: "50+ Participants Lead",
    detail:
      "Led hands-on AI agent and API integration sessions for 50+ student developers following Google Build with AI Bootcamp Kolkata.",
  },
];

const GRID_SIZE = 16;

type PaletteColor = 0 | 1 | 2 | 3; // 0: empty, 1: ink, 2: accent red, 3: cobalt blue

const createEmptyGrid = (): PaletteColor[][] =>
  Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));

const stampPattern = (coords: [number, number, PaletteColor][]): PaletteColor[][] => {
  const g = createEmptyGrid();
  for (const [r, c, color] of coords) {
    if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
      g[r][c] = color;
    }
  }
  return g;
};

// Crisp hand-authored preset pixel stamps
const PRESETS: Record<string, [number, number, PaletteColor][]> = {
  invader: [
    [3, 4, 1], [3, 10, 1],
    [4, 5, 1], [4, 9, 1],
    [5, 4, 1], [5, 5, 1], [5, 6, 1], [5, 7, 1], [5, 8, 1], [5, 9, 1], [5, 10, 1],
    [6, 3, 1], [6, 4, 1], [6, 6, 2], [6, 7, 1], [6, 8, 2], [6, 10, 1], [6, 11, 1],
    [7, 2, 1], [7, 3, 1], [7, 4, 1], [7, 5, 1], [7, 6, 1], [7, 7, 1], [7, 8, 1], [7, 9, 1], [7, 10, 1], [7, 11, 1], [7, 12, 1],
    [8, 2, 1], [8, 4, 1], [8, 5, 1], [8, 6, 1], [8, 7, 1], [8, 8, 1], [8, 9, 1], [8, 10, 1], [8, 12, 1],
    [9, 2, 1], [9, 4, 1], [9, 10, 1], [9, 12, 1],
    [10, 5, 2], [10, 6, 2], [10, 8, 2], [10, 9, 2],
  ],
  glider: [
    [2, 4, 2], [3, 5, 2], [4, 3, 2], [4, 4, 2], [4, 5, 2],
    [8, 10, 3], [9, 11, 3], [10, 9, 3], [10, 10, 3], [10, 11, 3],
    [10, 4, 1], [11, 5, 1], [12, 3, 1], [12, 4, 1], [12, 5, 1],
  ],
  heart: [
    [4, 4, 2], [4, 5, 2], [4, 10, 2], [4, 11, 2],
    [5, 3, 2], [5, 4, 2], [5, 5, 2], [5, 6, 2], [5, 9, 2], [5, 10, 2], [5, 11, 2], [5, 12, 2],
    [6, 3, 2], [6, 4, 2], [6, 5, 2], [6, 6, 2], [6, 7, 2], [6, 8, 2], [6, 9, 2], [6, 10, 2], [6, 11, 2], [6, 12, 2],
    [7, 4, 2], [7, 5, 2], [7, 6, 2], [7, 7, 2], [7, 8, 2], [7, 9, 2], [7, 10, 2], [7, 11, 2],
    [8, 5, 2], [8, 6, 2], [8, 7, 2], [8, 8, 2], [8, 9, 2], [8, 10, 2],
    [9, 6, 2], [9, 7, 2], [9, 8, 2], [9, 9, 2],
    [10, 7, 2], [10, 8, 2],
  ],
};

export const Explorations: React.FC = () => {
  const [grid, setGrid] = useState<PaletteColor[][]>(() => stampPattern(PRESETS.invader));
  const [brush, setBrush] = useState<PaletteColor>(2);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [lifeRunning, setLifeRunning] = useState<boolean>(false);
  const [generation, setGeneration] = useState<number>(0);
  const [activeMilestone, setActiveMilestone] = useState<MilestoneItem | null>(null);

  const stepLife = useCallback(() => {
    setGrid((prev) => {
      const next = createEmptyGrid();
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          let neighbors = 0;
          let dominantColor: PaletteColor = 1;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = (r + dr + GRID_SIZE) % GRID_SIZE;
              const nc = (c + dc + GRID_SIZE) % GRID_SIZE;
              const cell = prev[nr][nc];
              if (cell !== 0) {
                neighbors++;
                dominantColor = cell;
              }
            }
          }
          const alive = prev[r][c] !== 0;
          if (alive && (neighbors === 2 || neighbors === 3)) {
            next[r][c] = prev[r][c];
          } else if (!alive && neighbors === 3) {
            next[r][c] = dominantColor;
          }
        }
      }
      return next;
    });
    setGeneration((g) => g + 1);
  }, []);

  useEffect(() => {
    if (!lifeRunning) return;
    const id = window.setInterval(stepLife, 200);
    return () => window.clearInterval(id);
  }, [lifeRunning, stepLife]);

  useEffect(() => {
    const stop = () => setIsDrawing(false);
    window.addEventListener("mouseup", stop);
    return () => window.removeEventListener("mouseup", stop);
  }, []);

  const paintCell = (r: number, c: number) => {
    setGrid((prev) => {
      if (prev[r][c] === brush) return prev;
      const copy = prev.map((row) => [...row]);
      copy[r][c] = brush;
      return copy;
    });
  };

  const loadPreset = (key: keyof typeof PRESETS) => {
    pixelAudio.blip(600);
    setLifeRunning(false);
    setGeneration(0);
    setGrid(stampPattern(PRESETS[key]));
  };

  return (
    <section id="explorations" className="scroll-mt-16 py-16 md:py-24 border-b-2 border-px-border bg-px-bg">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 pb-8 border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-ink text-px-bg">
                06
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                Creative Sandbox &amp; Archive
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              Pixel Lab &amp; Milestones
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-xl leading-relaxed">
              Paint your own sprite on the 16&times;16 bitmap grid, run Conway&apos;s Game of Life, or inspect notable engineering milestones.
            </p>
          </div>
          <a
            href="https://github.com/codewithzubair07"
            target="_blank"
            rel="noopener noreferrer"
            className="px-btn self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-px-surface text-px-ink font-mono text-xs font-bold uppercase tracking-wider"
          >
            <span>Explore GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: 16x16 Interactive Pixel Canvas & Game of Life */}
          <div className="lg:col-span-5 px-box overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 border-b-2 border-px-border bg-px-alt font-mono text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-px-ink">
                <Sparkles className="w-3.5 h-3.5 text-px-accent" />
                PIXEL_CANVAS_16x16
              </span>
              <span className="text-px-muted">GEN:{generation}</span>
            </div>

            <div className="p-4">
              {/* Interactive 16x16 Grid */}
              <div
                onMouseLeave={() => setIsDrawing(false)}
                className="grid grid-cols-16 border-2 border-px-border bg-px-surface select-none aspect-square w-full"
                style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
              >
                {grid.map((row, rIdx) =>
                  row.map((val, cIdx) => {
                    const bgClass =
                      val === 0
                        ? "bg-px-surface"
                        : val === 1
                        ? "bg-px-ink"
                        : val === 2
                        ? "bg-px-accent"
                        : "bg-px-blue";
                    return (
                      <div
                        key={`${rIdx}-${cIdx}`}
                        onMouseDown={() => {
                          setIsDrawing(true);
                          if (brush === 0) pixelAudio.tick();
                          else pixelAudio.note(Math.floor(((GRID_SIZE - 1 - rIdx) / (GRID_SIZE - 1)) * 9));
                          paintCell(rIdx, cIdx);
                        }}
                        onMouseEnter={() => {
                          if (isDrawing) {
                            if (grid[rIdx][cIdx] !== brush) {
                              if (brush === 0) pixelAudio.tick();
                              else pixelAudio.note(Math.floor(((GRID_SIZE - 1 - rIdx) / (GRID_SIZE - 1)) * 9));
                            }
                            paintCell(rIdx, cIdx);
                          }
                        }}
                        className={`border-[0.5px] border-px-hairline cursor-crosshair transition-colors duration-75 ${bgClass}`}
                      />
                    );
                  })
                )}
              </div>

              {/* Brush Colors & Life Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 1 as PaletteColor, label: "Ink", cls: "bg-px-ink" },
                      { id: 2 as PaletteColor, label: "Red", cls: "bg-px-accent" },
                      { id: 3 as PaletteColor, label: "Blue", cls: "bg-px-blue" },
                      { id: 0 as PaletteColor, label: "Erase", cls: "bg-px-surface" },
                    ]
                  ).map((swatch) => (
                    <button
                      key={swatch.id}
                      type="button"
                      title={swatch.label}
                      onClick={() => {
                        pixelAudio.tick();
                        setBrush(swatch.id);
                      }}
                      className={`w-7 h-7 border-2 border-px-border ${swatch.cls} cursor-pointer flex items-center justify-center ${
                        brush === swatch.id ? "ring-2 ring-px-accent ring-offset-1 ring-offset-px-bg" : ""
                      }`}
                    >
                      {swatch.id === 0 && <span className="font-mono text-[9px] text-px-muted">X</span>}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.blip(lifeRunning ? 400 : 620);
                      setLifeRunning((r) => !r);
                    }}
                    className={`px-2.5 py-1.5 border-2 border-px-border font-bold inline-flex items-center gap-1 cursor-pointer ${
                      lifeRunning ? "bg-px-ok text-px-accent-ink" : "bg-px-surface text-px-ink hover:bg-px-alt"
                    }`}
                  >
                    {lifeRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{lifeRunning ? "PAUSE" : "LIFE"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.tick();
                      stepLife();
                    }}
                    title="Step 1 generation"
                    className="p-1.5 border-2 border-px-border bg-px-surface text-px-ink hover:bg-px-alt cursor-pointer"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.tick();
                      setLifeRunning(false);
                      setGeneration(0);
                      setGrid(createEmptyGrid());
                    }}
                    title="Clear canvas"
                    className="p-1.5 border-2 border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick Sprite Stamps */}
              <div className="mt-3 pt-3 border-t border-px-hairline flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                <span className="text-px-muted mr-1">STAMPS:</span>
                {(["invader", "glider", "heart"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => loadPreset(k)}
                    className="px-2 py-0.5 border border-px-border bg-px-alt hover:bg-px-ink hover:text-px-bg text-px-ink uppercase font-semibold cursor-pointer transition-colors"
                  >
                    {k}
                  </button>
                ))}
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
                className="px-box-sm p-5 text-left group hover:-translate-y-0.5 transition-transform cursor-pointer flex flex-col justify-between gap-4"
              >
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
