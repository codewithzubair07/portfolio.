import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Video,
  FileText,
  Camera,
  Square,
  Circle,
  Upload,
  Play,
  Trash2,
  Download,
  X,
  ArrowUpRight,
  ArrowLeft,
  Lock,
  Unlock,
  Check,
  Share2,
  Database,
} from "lucide-react";
import {
  AdaptiveVideoFrame,
  type VideoDimensions,
} from "./AdaptiveVideoFrame";
import {
  type VlogEntry,
  verifyOwnerPassword,
  fetchPublicVlogs,
  fetchSingleVlog,
  uploadVlogVideoToServer,
  createVlogOnServer,
  deleteVlogOnServer,
} from "../utils/portfolioApi";
import { pixelAudio } from "../utils/pixelAudio";

function isDirectVideoSrc(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith("/") ||
    url.includes("/media/vlogs/") ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)
  );
}

interface VlogsProps {
  standalone?: boolean;
  initialVlogId?: string;
}

function resolveTargetVlogId(initialVlogId?: string): string | undefined {
  if (initialVlogId) return initialVlogId;
  if (typeof window === "undefined") return undefined;
  return new URLSearchParams(window.location.search).get("vlog") || undefined;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const Vlogs: React.FC<VlogsProps> = ({
  standalone = false,
  initialVlogId,
}) => {
  // Always starts locked on page load; verified password kept only in React state
  const [ownerPassword, setOwnerPassword] = useState<string | null>(null);
  const [backendWritable, setBackendWritable] = useState<boolean>(true);
  const ownerUnlocked = ownerPassword !== null;
  const [showLockPrompt, setShowLockPrompt] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [tab, setTab] = useState<"feed" | "studio">("feed");
  const [filter, setFilter] = useState<"all" | "video" | "written">("all");
  const [vlogs, setVlogs] = useState<VlogEntry[]>([]);
  const [loadingFeed, setLoadingFeed] = useState<boolean>(true);
  const [serverError, setServerError] = useState<string | null>(null);

  // Studio states
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Devlog");
  const [script, setScript] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [prompterMode, setPrompterMode] = useState(false);
  const [prompterPlaying, setPrompterPlaying] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  // Camera / Recorder states
  const [camActive, setCamActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [camError, setCamError] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedPreviewUrl, setRecordedPreviewUrl] = useState<string | null>(null);
  const [studioDims, setStudioDims] = useState<VideoDimensions | null>(null);

  // Player Modal states
  const [activeVlog, setActiveVlog] = useState<VlogEntry | null>(null);
  const [missingSharedNotice, setMissingSharedNotice] = useState<boolean>(false);
  const [modalDims, setModalDims] = useState<VideoDimensions | null>(null);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const prompterBoxRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visibleVlogs =
    filter === "all" ? vlogs : vlogs.filter((v) => v.kind === filter);

  // Load public vlog catalog from SQLite database for EVERY visitor
  useEffect(() => {
    let cancelled = false;
    fetchPublicVlogs()
      .then((list) => {
        if (cancelled) return;
        setVlogs(list);
        setLoadingFeed(false);
        const targetId = resolveTargetVlogId(initialVlogId);
        if (targetId) {
          const match = list.find((v) => v.id === targetId);
          if (match) {
            setActiveVlog(match);
          } else {
            fetchSingleVlog(targetId)
              .then((single) => {
                if (cancelled) return;
                if (single) setActiveVlog(single);
                else setMissingSharedNotice(true);
              })
              .catch(() => {
                if (!cancelled) setMissingSharedNotice(true);
              });
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadingFeed(false);
          setServerError("Backend server offline. Start with 'npm run dev' or 'npm start'.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialVlogId]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      setRecSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => {
    if (!prompterMode || !prompterPlaying) return;
    const id = window.setInterval(() => {
      if (prompterBoxRef.current) {
        prompterBoxRef.current.scrollTop += 1;
      }
    }, 45);
    return () => window.clearInterval(id);
  }, [prompterMode, prompterPlaying]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recordedPreviewUrl) URL.revokeObjectURL(recordedPreviewUrl);
    };
  }, [recordedPreviewUrl]);

  const stopCamera = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
    setCamActive(false);
    setRecording(false);
    setStudioDims(null);
  };

  const handleUnlockAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const entered = pinInput.trim();
    if (!entered) return;

    setVerifying(true);
    try {
      const result = await verifyOwnerPassword(entered);
      if (result.ok) {
        pixelAudio.ship();
        setOwnerPassword(entered);
        setBackendWritable(result.backendWritable);
        setShowLockPrompt(false);
        setPinInput("");
        setTab(result.backendWritable ? "studio" : "feed");
      } else {
        pixelAudio.error();
        setAuthError("Incorrect owner password.");
      }
    } catch {
      pixelAudio.error();
      setAuthError("Could not reach backend auth server.");
    } finally {
      setVerifying(false);
    }
  };

  const lockSession = () => {
    pixelAudio.tick();
    stopCamera();
    setOwnerPassword(null);
    setTab("feed");
  };

  const startCamera = async () => {
    if (!ownerUnlocked) return;
    setCamError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError("Camera/Mic recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: true,
      });
      streamRef.current = stream;
      setCamActive(true);
      window.setTimeout(() => {
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
          liveVideoRef.current.play().catch(() => {});
        }
      }, 30);
    } catch {
      setCamError(
        "Camera or mic permission denied/unavailable. You can still write a vlog, upload a clip, or paste a video link."
      );
    }
  };

  const startRecording = () => {
    if (!ownerUnlocked || !streamRef.current) return;
    chunksRef.current = [];
    setRecordedBlob(null);
    if (recordedPreviewUrl) {
      URL.revokeObjectURL(recordedPreviewUrl);
      setRecordedPreviewUrl(null);
    }
    setRecSeconds(0);

    const mimeCandidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType = mimeCandidates.find(
      (m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)
    );

    try {
      const rec = mimeType
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);

      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mimeType || "video/webm",
        });
        setRecordedBlob(blob);
        setRecordedPreviewUrl(URL.createObjectURL(blob));
        setRecording(false);
      };

      recorderRef.current = rec;
      rec.start(250);
      setRecording(true);
    } catch {
      setCamError("Could not initialize MediaRecorder on this device.");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!ownerUnlocked) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (recordedPreviewUrl) URL.revokeObjectURL(recordedPreviewUrl);
    setStudioDims(null);
    setRecordedBlob(file);
    setRecordedPreviewUrl(URL.createObjectURL(file));
    setCamError(null);
    pixelAudio.blip(580);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerPassword) return;
    setUploadErr(null);

    const cleanTitle = title.trim();
    const cleanScript = script.trim();
    if (!cleanTitle || (!cleanScript && !recordedBlob && !externalUrl.trim())) {
      pixelAudio.error();
      setPublishNotice("Add a title and either write a script or attach/record video.");
      return;
    }

    let videoUrl = externalUrl.trim() || undefined;

    if (recordedBlob && !videoUrl) {
      try {
        setUploadPct(0);
        videoUrl = await uploadVlogVideoToServer(recordedBlob, ownerPassword, (pct) =>
          setUploadPct(pct)
        );
      } catch (err) {
        setUploadPct(null);
        pixelAudio.error();
        setUploadErr(err instanceof Error ? err.message : "Upload failed.");
        return;
      } finally {
        setUploadPct(null);
      }
    }

    const duration = recordedBlob
      ? recSeconds > 0
        ? formatSeconds(recSeconds)
        : "VIDEO"
      : videoUrl
      ? "VIDEO"
      : `${Math.max(1, Math.ceil(cleanScript.split(/\s+/).length / 130))} min read`;

    try {
      const saved = await createVlogOnServer(
        {
          title: cleanTitle,
          category: category.trim() || "Devlog",
          duration,
          script: cleanScript || "Recorded video episode.",
          externalVideoUrl: videoUrl,
        },
        ownerPassword
      );

      setVlogs((prev) => [saved, ...prev]);

      const shareUrl = `${window.location.origin}/?vlog=${encodeURIComponent(saved.id)}`;
      setGeneratedLink(shareUrl);
      navigator.clipboard?.writeText(shareUrl).catch(() => {});

      stopCamera();
      setTitle("");
      setScript("");
      setExternalUrl("");
      setRecordedBlob(null);
      if (recordedPreviewUrl) {
        URL.revokeObjectURL(recordedPreviewUrl);
        setRecordedPreviewUrl(null);
      }
      setRecSeconds(0);
      setPrompterMode(false);
      setPrompterPlaying(false);
      setPublishNotice(
        `Saved ${saved.episode} to public/data/vlogs.json & public/media/vlogs! Run git push to publish to juberquraishi.dev.`
      );
      pixelAudio.ship();
      setTab("feed");
    } catch (err) {
      pixelAudio.error();
      setUploadErr(err instanceof Error ? err.message : "Failed saving vlog.");
    }
  };

  const openVlog = (vlog: VlogEntry) => {
    pixelAudio.blip(520);
    setModalDims(null);
    setActiveVlog(vlog);
  };

  const shareVlogLink = async (vlog: VlogEntry) => {
    const shareUrl = `${window.location.origin}/?vlog=${encodeURIComponent(vlog.id)}`;
    setGeneratedLink(shareUrl);
    pixelAudio.blip(620);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${vlog.episode}: ${vlog.title}`,
          text: vlog.script.slice(0, 120),
          url: shareUrl,
        });
        setSharedId(vlog.id);
        window.setTimeout(() => setSharedId(null), 2000);
        return;
      } catch {
        // Fallback cleanly to clipboard copy
      }
    }
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setSharedId(vlog.id);
    window.setTimeout(() => setSharedId(null), 2000);
  };

  const deleteVlog = async (id: string) => {
    if (!ownerPassword) return;
    pixelAudio.tick();
    try {
      await deleteVlogOnServer(id, ownerPassword);
      setVlogs((prev) => prev.filter((v) => v.id !== id));
      if (activeVlog?.id === id) {
        setActiveVlog(null);
      }
    } catch {
      pixelAudio.error();
    }
  };

  return (
    <section
      id="vlogs"
      className={`${
        standalone ? "pt-24 sm:pt-28 pb-20 min-h-[82vh]" : "scroll-mt-16 py-16 md:py-24"
      } border-b-2 border-px-border bg-px-bg`}
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 pb-8 border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-accent text-px-accent-ink">
                05
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                {ownerUnlocked ? "Owner Vlog Studio" : "Dev Vlogs"}
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              {ownerUnlocked ? "Vlog Studio & Feed" : "Engineering Vlogs"}
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-xl leading-relaxed">
              {ownerUnlocked
                ? "Connected to your self-hosted SQLite database & media storage. Published vlogs appear immediately for every visitor."
                : "Short engineering build logs, recorded walkthroughs, and architecture stories."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            {standalone && (
              <Link
                to="/"
                onClick={() => pixelAudio.tick()}
                className="px-btn inline-flex items-center gap-2 px-4 py-2 bg-px-surface text-px-ink font-mono text-xs font-bold uppercase"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back Home</span>
              </Link>
            )}

            {ownerUnlocked ? (
              <button
                type="button"
                onClick={lockSession}
                className="px-btn inline-flex items-center gap-1.5 px-3.5 py-2 bg-px-ink text-px-bg font-mono text-xs font-bold uppercase cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5 text-px-ok" />
                <span>Lock Studio</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  pixelAudio.tick();
                  setAuthError(null);
                  setShowLockPrompt((v) => !v);
                }}
                title="Owner login to record & publish vlogs"
                className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-muted hover:text-px-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-px-accent" />
                <span>Owner</span>
              </button>
            )}
          </div>
        </div>

        {/* Owner Password Prompt */}
        {!ownerUnlocked && showLockPrompt && (
          <form
            onSubmit={handleUnlockAttempt}
            className="px-box-sm p-5 mb-8 max-w-md bg-px-surface space-y-3"
          >
            <div className="font-mono text-xs font-bold text-px-ink flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-px-accent" />
              <span>OWNER PASSWORD REQUIRED</span>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter owner password..."
                className="flex-1 px-3 py-2 border-2 border-px-border bg-px-bg font-mono text-xs text-px-ink focus:outline-none"
              />
              <button
                type="submit"
                disabled={verifying}
                className="px-btn px-4 py-2 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-60"
              >
                {verifying ? "..." : "Unlock"}
              </button>
            </div>
            {authError && (
              <p className="font-mono text-[11px] text-px-accent font-semibold">
                {authError}
              </p>
            )}
          </form>
        )}

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <button
              type="button"
              onClick={() => {
                pixelAudio.tick();
                stopCamera();
                setTab("feed");
              }}
              className={`px-4 py-2 border-2 border-px-border font-bold cursor-pointer transition-all ${
                tab === "feed"
                  ? "bg-px-ink text-px-bg"
                  : "bg-px-surface text-px-ink hover:bg-px-alt shadow-px-sm"
              }`}
            >
              EPISODES ({vlogs.length})
            </button>

            {ownerUnlocked && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.blip(560);
                    setPublishNotice(null);
                    setTab("studio");
                  }}
                  className={`px-4 py-2 border-2 border-px-border font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    tab === "studio"
                      ? "bg-px-accent text-px-accent-ink"
                      : "bg-px-surface text-px-ink hover:bg-px-alt shadow-px-sm"
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>+ WRITE / RECORD VLOG</span>
                </button>

                <span className="inline-flex items-center gap-1.5 px-3 py-2 border-2 border-px-border bg-px-surface font-bold text-[11px]">
                  <Database className={`w-3.5 h-3.5 ${backendWritable ? "text-px-ok" : "text-px-amber"}`} />
                  <span className={backendWritable ? "text-px-ok" : "text-px-amber"}>
                    {backendWritable ? "LOCAL DB -> GIT SYNC READY" : "VERCEL CDN (RECORD LOCALLY & GIT PUSH)"}
                  </span>
                </span>
              </>
            )}
          </div>

          {tab === "feed" && (
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              {(
                [
                  { id: "all", label: "ALL" },
                  { id: "video", label: "VIDEO" },
                  { id: "written", label: "WRITTEN" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    pixelAudio.tick();
                    setFilter(f.id);
                  }}
                  className={`px-2.5 py-1 border border-px-border cursor-pointer ${
                    filter === f.id
                      ? "bg-px-accent text-px-accent-ink font-bold"
                      : "bg-px-surface text-px-muted hover:text-px-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {missingSharedNotice && (
          <div className="mb-6 px-4 py-2.5 border-2 border-px-border bg-px-surface font-mono text-xs text-px-accent font-bold flex items-center justify-between">
            <span>&gt; That shared episode link was not found.</span>
            <button
              type="button"
              onClick={() => setMissingSharedNotice(false)}
              className="text-px-muted hover:text-px-ink cursor-pointer ml-3 shrink-0"
            >
              [X]
            </button>
          </div>
        )}

        {uploadPct !== null && (
          <div className="mb-6 p-3 border-2 border-px-border bg-px-surface font-mono text-xs">
            <div className="flex items-center justify-between mb-1.5 font-bold text-px-ink">
              <span>UPLOADING VIDEO TO YOUR SERVER...</span>
              <span className="text-px-accent">{uploadPct}%</span>
            </div>
            <div className="px-loader-track w-full h-4">
              <div className="px-loader-segments" style={{ width: `${uploadPct}%` }} />
            </div>
          </div>
        )}

        {uploadErr && (
          <div className="mb-6 px-4 py-2.5 border-2 border-px-accent bg-px-surface font-mono text-xs text-px-accent font-bold flex items-center justify-between">
            <span>&gt; {uploadErr}</span>
            <button
              type="button"
              onClick={() => setUploadErr(null)}
              className="cursor-pointer ml-3"
            >
              [X]
            </button>
          </div>
        )}

        {ownerUnlocked && generatedLink && (
          <div className="mb-6 p-3.5 border-2 border-px-border bg-px-surface font-mono text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-px-sm">
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-bold text-px-ok uppercase block mb-0.5">
                PUBLIC VLOG LINK (ALSO LISTED IN PUBLIC DIRECTORY):
              </span>
              <div className="text-px-ink truncate select-all bg-px-bg px-2.5 py-1 border border-px-hairline">
                {generatedLink}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(generatedLink).catch(() => {});
                  pixelAudio.blip(640);
                }}
                className="px-btn px-3 py-1.5 bg-px-accent text-px-accent-ink font-bold cursor-pointer"
              >
                Copy URL
              </button>
              <button
                type="button"
                onClick={() => setGeneratedLink(null)}
                className="px-2 py-1.5 border border-px-border bg-px-alt text-px-ink cursor-pointer"
              >
                [X]
              </button>
            </div>
          </div>
        )}

        {publishNotice && tab === "feed" && ownerUnlocked && (
          <div className="mb-6 px-4 py-2.5 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ok font-bold flex items-center justify-between">
            <span>&gt; {publishNotice}</span>
            <button
              type="button"
              onClick={() => setPublishNotice(null)}
              className="text-px-muted hover:text-px-ink cursor-pointer"
            >
              [X]
            </button>
          </div>
        )}

        {/* TAB 1: PUBLIC VLOG DIRECTORY */}
        {tab === "feed" || !ownerUnlocked ? (
          loadingFeed ? (
            <div className="px-box p-10 text-center font-mono text-xs text-px-muted">
              Loading vlogs from database...
            </div>
          ) : serverError ? (
            <div className="px-box p-8 text-center font-mono text-xs text-px-accent">
              {serverError}
            </div>
          ) : visibleVlogs.length === 0 ? (
            <div className="px-box p-10 text-center font-mono text-xs text-px-muted">
              No {filter === "all" ? "" : filter} vlogs published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {visibleVlogs.map((vlog) => (
                <article
                  key={vlog.id}
                  onClick={() => openVlog(vlog)}
                  className="px-box-sm bg-px-surface flex flex-col justify-between group cursor-pointer hover:-translate-y-1 transition-transform"
                >
                  <div>
                    <div className="flex items-center justify-between px-3.5 py-2 border-b-2 border-px-border bg-px-alt font-mono text-[10px] font-bold">
                      <span className="text-px-ink">
                        {vlog.episode} // {vlog.category}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 border border-px-border ${
                          vlog.kind === "video"
                            ? "bg-px-accent text-px-accent-ink"
                            : "bg-px-surface text-px-ink"
                        }`}
                      >
                        {vlog.kind === "video" ? "VIDEO" : "SCRIPT"}
                      </span>
                    </div>

                    <div className="p-4 sm:p-5">
                      <h3 className="font-display font-bold text-lg text-px-ink group-hover:text-px-accent transition-colors leading-snug mb-2">
                        {vlog.title}
                      </h3>
                      <p className="text-xs text-px-muted leading-relaxed line-clamp-3">
                        {vlog.script}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 sm:px-5 py-3 border-t border-px-hairline flex items-center justify-between font-mono text-[11px] text-px-muted">
                    <span>
                      {vlog.date} &bull; {vlog.duration}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          shareVlogLink(vlog);
                        }}
                        title="Copy shareable vlog link"
                        className="inline-flex items-center gap-1 px-2 py-0.5 border border-px-hairline hover:border-px-border bg-px-bg text-px-ink hover:text-px-accent cursor-pointer"
                      >
                        {sharedId === vlog.id ? (
                          <Check className="w-3 h-3 text-px-ok" />
                        ) : (
                          <Share2 className="w-3 h-3" />
                        )}
                        <span>{sharedId === vlog.id ? "COPIED" : "SHARE"}</span>
                      </button>
                      <span className="inline-flex items-center gap-1 font-bold text-px-ink group-hover:text-px-accent">
                        <Play className="w-3 h-3" />
                        OPEN
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          /* TAB 2: OWNER-ONLY RECORD + UPLOAD STUDIO */
          <form onSubmit={handlePublish} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 px-box overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between px-3.5 py-2 border-b-2 border-px-border bg-px-alt font-mono text-[11px] font-bold">
                  <span className="flex items-center gap-2 text-px-ink">
                    <Camera className="w-3.5 h-3.5 text-px-accent" />
                    RECORDER.CAM
                  </span>
                  <span className="flex items-center gap-2">
                    {studioDims && (
                      <span className="text-[10px] text-px-muted">
                        {studioDims.w}&times;{studioDims.h}
                      </span>
                    )}
                    {recording && (
                      <span className="inline-flex items-center gap-1 text-px-accent">
                        <span className="w-2 h-2 bg-px-accent inline-block animate-cursor-blink" />
                        REC {formatSeconds(recSeconds)}
                      </span>
                    )}
                    {!recording && recordedBlob && (
                      <span className="text-px-ok">CLIP READY</span>
                    )}
                    {!recording && !recordedBlob && camActive && (
                      <span className="text-px-ok">CAM LIVE</span>
                    )}
                    {!camActive && !recordedBlob && (
                      <span className="text-px-muted">STANDBY</span>
                    )}
                  </span>
                </div>

                <div className="border-b-2 border-px-border">
                  {recordedPreviewUrl && !camActive ? (
                    <AdaptiveVideoFrame
                      key={recordedPreviewUrl}
                      src={recordedPreviewUrl}
                      controls
                      maxHeightClass="max-h-[65vh]"
                      onDimensions={setStudioDims}
                    />
                  ) : camActive ? (
                    <AdaptiveVideoFrame
                      key="live-cam"
                      videoRef={liveVideoRef}
                      muted
                      playsInline
                      mirrored
                      maxHeightClass="max-h-[65vh]"
                      onDimensions={setStudioDims}
                    />
                  ) : (
                    <div className="aspect-video w-full bg-[#111214] flex items-center justify-center p-6 text-center font-mono text-xs text-[#989489]">
                      <div className="max-w-xs">
                        <Camera className="w-8 h-8 mx-auto mb-2.5 text-[#efece4]/50" />
                        <p className="mb-1 text-[#efece4]">Owner Camera Standby</p>
                        <p className="text-[11px] leading-relaxed">
                          Record or upload a clip. Saves directly to your server database so every visitor sees it in Vlogs.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-px-surface space-y-3">
                {camError && (
                  <div className="p-2.5 border border-px-accent bg-px-bg font-mono text-[11px] text-px-accent">
                    {camError}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  {!camActive ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-btn inline-flex items-center gap-1.5 px-3.5 py-2 bg-px-ink text-px-bg font-bold cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{recordedPreviewUrl ? "Record New Clip" : "Enable Camera"}</span>
                    </button>
                  ) : (
                    <>
                      {!recording ? (
                        <button
                          type="button"
                          onClick={startRecording}
                          className="px-btn inline-flex items-center gap-1.5 px-3.5 py-2 bg-px-accent text-px-accent-ink font-bold cursor-pointer"
                        >
                          <Circle className="w-3 h-3 fill-current" />
                          <span>Start Recording</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="px-btn inline-flex items-center gap-1.5 px-3.5 py-2 bg-px-accent text-px-accent-ink font-bold cursor-pointer"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          <span>Stop ({formatSeconds(recSeconds)})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-btn px-3 py-2 bg-px-alt text-px-ink font-bold cursor-pointer"
                      >
                        Stop Cam
                      </button>
                    </>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-ink font-bold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Video</span>
                  </button>

                  {recordedPreviewUrl && (
                    <a
                      href={recordedPreviewUrl}
                      download={`${(title.trim() || "juber-vlog")
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")}.webm`}
                      className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-ink font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.WEBM</span>
                    </a>
                  )}
                </div>

                <div>
                  <label className="font-mono text-[10px] uppercase text-px-muted block mb-1">
                    Or Paste External Video Link (YouTube / Loom / MP4 — Optional)
                  </label>
                  <input
                    type="text"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-1.5 border-2 border-px-hairline focus:border-px-border bg-px-bg font-mono text-xs text-px-ink focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 px-box overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between px-3.5 py-2 border-b-2 border-px-border bg-px-alt font-mono text-[11px] font-bold">
                  <span className="flex items-center gap-2 text-px-ink">
                    <FileText className="w-3.5 h-3.5 text-px-accent" />
                    SCRIPT_EDITOR.MD
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.tick();
                      setPrompterMode((p) => !p);
                    }}
                    className={`px-2 py-0.5 border border-px-border text-[10px] cursor-pointer ${
                      prompterMode
                        ? "bg-px-accent text-px-accent-ink"
                        : "bg-px-surface text-px-ink"
                    }`}
                  >
                    {prompterMode ? "EDIT MODE" : "TELEPROMPTER"}
                  </button>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="font-mono text-[10px] uppercase text-px-muted block mb-1">
                        Vlog Title *
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Debugging WebSocket Reconnects Live"
                        className="w-full px-3 py-2 border-2 border-px-border bg-px-bg font-mono text-xs text-px-ink focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] uppercase text-px-muted block mb-1">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-2.5 py-2 border-2 border-px-border bg-px-bg font-mono text-xs text-px-ink focus:outline-none cursor-pointer"
                      >
                        <option value="Devlog">Devlog</option>
                        <option value="AI Systems">AI Systems</option>
                        <option value="Open Source">Open Source</option>
                        <option value="Hackathon">Hackathon</option>
                      </select>
                    </div>
                  </div>

                  {prompterMode ? (
                    <div className="border-2 border-px-border bg-[#111214] text-[#efece4] p-4">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#3a3e47] font-mono text-[10px]">
                        <span className="text-[#ff4f3a] font-bold">
                          TELEPROMPTER VIEW
                        </span>
                        <button
                          type="button"
                          onClick={() => setPrompterPlaying((p) => !p)}
                          className="px-2 py-0.5 border border-[#efece4] text-[#efece4] hover:bg-[#efece4] hover:text-[#111214] cursor-pointer"
                        >
                          {prompterPlaying ? "PAUSE SCROLL" : "AUTO SCROLL"}
                        </button>
                      </div>
                      <div
                        ref={prompterBoxRef}
                        className="h-52 overflow-y-auto font-mono text-base sm:text-lg leading-relaxed whitespace-pre-wrap pr-2"
                      >
                        {script.trim() ||
                          "Write your script in Edit Mode first, then switch back to Teleprompter to read smoothly while recording!"}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="font-mono text-[10px] uppercase text-px-muted block mb-1">
                        Write Vlog Script / Notes
                      </label>
                      <textarea
                        rows={8}
                        value={script}
                        onChange={(e) => setScript(e.target.value)}
                        placeholder="Write your vlog talking points, architecture notes, or full episode essay..."
                        className="w-full px-3 py-2.5 border-2 border-px-border bg-px-bg font-mono text-xs text-px-ink leading-relaxed focus:outline-none resize-y"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 border-t-2 border-px-hairline bg-px-alt flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[10px] text-px-muted">
                  Saves to SQLite + server media storage (publicly visible in Vlogs)
                </span>
                <button
                  type="submit"
                  disabled={uploadPct !== null}
                  className="px-btn px-5 py-2.5 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                >
                  {uploadPct !== null ? `Uploading ${uploadPct}%...` : "Publish Vlog"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Episode Reader & Video Player Modal */}
      {activeVlog && (
        <div
          onClick={() => setActiveVlog(null)}
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="px-box w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-xs font-bold">
              <span>
                {activeVlog.episode} // {activeVlog.category}
                {modalDims && (
                  <span className="ml-2 text-px-muted font-normal">
                    ({modalDims.w}&times;{modalDims.h})
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => setActiveVlog(null)}
                className="p-1 border border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
                aria-label="Close vlog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto">
              {isDirectVideoSrc(activeVlog.externalVideoUrl) && (
                <div className="border-b-2 border-px-border">
                  <AdaptiveVideoFrame
                    key={activeVlog.externalVideoUrl}
                    src={activeVlog.externalVideoUrl}
                    controls
                    maxHeightClass="max-h-[62vh]"
                    onDimensions={setModalDims}
                  />
                </div>
              )}

              <div className="p-6 md:p-8">
                <div className="font-mono text-xs text-px-muted mb-2">
                  {activeVlog.date} &bull; {activeVlog.duration}
                </div>
                <h3 className="font-display font-bold text-2xl sm:text-3xl text-px-ink mb-4">
                  {activeVlog.title}
                </h3>

                {activeVlog.externalVideoUrl && !isDirectVideoSrc(activeVlog.externalVideoUrl) && (
                  <div className="mb-5">
                    <a
                      href={activeVlog.externalVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-btn inline-flex items-center gap-2 px-4 py-2 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Watch Episode Video</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                <div className="p-4 border-2 border-px-hairline bg-px-bg font-mono text-xs sm:text-sm text-px-ink leading-relaxed whitespace-pre-wrap mb-6">
                  {activeVlog.script}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-px-hairline">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => shareVlogLink(activeVlog)}
                      className="px-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-px-surface text-px-ink font-mono text-xs font-bold cursor-pointer"
                    >
                      {sharedId === activeVlog.id ? (
                        <Check className="w-3.5 h-3.5 text-px-ok" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5 text-px-accent" />
                      )}
                      <span>{sharedId === activeVlog.id ? "Link Copied!" : "Share Link"}</span>
                    </button>

                    {ownerUnlocked && isDirectVideoSrc(activeVlog.externalVideoUrl) && (
                      <a
                        href={activeVlog.externalVideoUrl}
                        download={`${activeVlog.episode.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webm`}
                        className="px-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-px-surface text-px-ink font-mono text-xs font-bold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    )}

                    {ownerUnlocked && (
                      <button
                        type="button"
                        onClick={() => deleteVlog(activeVlog.id)}
                        className="px-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-px-surface text-px-accent font-mono text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveVlog(null)}
                    className="px-btn px-4 py-2 bg-px-ink text-px-bg font-mono text-xs font-bold uppercase cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Vlogs;
