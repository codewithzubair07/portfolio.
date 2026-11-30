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
  Copy,
  Check,
  Share2,
  Cloud,
} from "lucide-react";
import {
  AdaptiveVideoFrame,
  type VideoDimensions,
} from "./AdaptiveVideoFrame";
import {
  encodeSharedVlog,
  decodeSharedVlog,
  loadCloudConfig,
  saveCloudConfig,
  isCloudConfigured,
  uploadVideoToCloud,
  type CloudConfig,
} from "../utils/vlogShare";
import {
  type VlogEntry,
  loadSavedVlogs,
  saveVlogList,
  saveVideoBlob,
  getVideoBlob,
  deleteVideoBlob,
} from "../utils/vlogStore";
import { pixelAudio } from "../utils/pixelAudio";

const DEFAULT_VLOGS: VlogEntry[] = [
  {
    id: "default-ep-01",
    episode: "EP.01",
    title: "Inside Particle: 24/7 Voice AI Daemon on Ubuntu",
    category: "AI Systems",
    date: "Oct 2026",
    duration: "04:20",
    kind: "written",
    isDefault: true,
    script:
      "Hey everyone — today I'm walking through how Particle runs 24/7 as a systemd daemon on Ubuntu. The biggest challenge wasn't calling Gemini or ElevenLabs, it was keeping end-to-end voice latency under 3 seconds while reading ChromaDB conversation history. Splitting Voxtral STT streaming from the memory fetch shaved over 1.1s off every turn.",
  },
  {
    id: "default-ep-02",
    episode: "EP.02",
    title: "Shipping 168 Open-Source PRs: Debugging Real Codebases",
    category: "Open Source",
    date: "Sep 2026",
    duration: "06:10",
    kind: "written",
    isDefault: true,
    script:
      "People often ask how you ramp up quickly across 102 repositories. My rule is simple: reproduce the failure locally with a minimal test first. Whether it was Rust mutation fuzzing in vero-audit-guard or fixing WebSocket reconnect leaks in Xconfess, reading existing test suites saves hours of guesswork.",
  },
  {
    id: "default-ep-03",
    episode: "EP.03",
    title: "ProofLend Build Log: Zero-Knowledge Eligibility in 48 Hours",
    category: "Hackathon",
    date: "Aug 2026",
    duration: "03:45",
    kind: "written",
    isDefault: true,
    script:
      "Quick hackathon devlog from MLH Midnight! We wanted borrowers to prove loan eligibility without leaking bank statements. Using Compact smart contracts, the client builds a private witness locally and sends only the cryptographic proof on-chain — placing Top 50 in the global AI track.",
  },
];

const OWNER_PIN_HASH =
  (import.meta.env.VITE_OWNER_PIN_HASH as string | undefined)?.trim().toLowerCase() ||
  "d54b9bf4320c16608bb8f931b89d6e1e7146b5d8debac36c8123c2f395e980db";

// Pure SHA-256 fallback in case window.crypto.subtle is unavailable on non-HTTPS LAN origins
function sha256FallbackHex(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = "";
  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;
  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = true;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  const msg = ascii + "\x80";
  let padded = msg;
  while ((padded.length % 64) - 56) padded += "\x00";
  for (let i = 0; i < padded.length; i++) {
    const j = padded.charCodeAt(i);
    if (j >> 8) return "";
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash.pop();
      hash[4] = (hash[4] + temp1) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return sha256FallbackHex(input);
}

function isDirectVideoSrc(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith("/") ||
    url.includes("/video/upload/") ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)
  );
}

interface VlogsProps {
  standalone?: boolean;
  initialVlogId?: string;
}

interface InitialWatchState {
  active: VlogEntry | null;
  missing: boolean;
}

function resolveInitialWatchState(initialVlogId?: string): InitialWatchState {
  if (typeof window === "undefined") {
    return { active: null, missing: false };
  }
  const params = new URLSearchParams(window.location.search);
  const watchToken = params.get("watch") || params.get("v");
  if (watchToken) {
    const decoded = decodeSharedVlog(watchToken);
    if (decoded) {
      return {
        active: {
          id: `shared-${watchToken.slice(0, 12)}`,
          episode: "SHARED",
          title: decoded.t,
          category: decoded.c,
          date: decoded.d,
          duration: decoded.du,
          script: decoded.s,
          kind: decoded.u ? "video" : "written",
          externalVideoUrl: decoded.u,
          isDefault: true,
        },
        missing: false,
      };
    }
    return { active: null, missing: true };
  }

  const targetId = initialVlogId || params.get("vlog") || undefined;
  if (!targetId) return { active: null, missing: false };
  const saved = loadSavedVlogs();
  const found = [...saved, ...DEFAULT_VLOGS].find((v) => v.id === targetId) || null;
  return { active: found, missing: !found };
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
  // Starts locked on every visit/reload so owner password is always requested
  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(false);
  const [showLockPrompt, setShowLockPrompt] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<"feed" | "studio">("feed");
  const [filter, setFilter] = useState<"all" | "video" | "written">("all");
  const [userVlogs, setUserVlogs] = useState<VlogEntry[]>(() => loadSavedVlogs());

  // Studio states
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Devlog");
  const [script, setScript] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [prompterMode, setPrompterMode] = useState(false);
  const [prompterPlaying, setPrompterPlaying] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);

  // Cloud upload & generated share URL states
  const [cloudCfg, setCloudCfg] = useState<CloudConfig>(() => loadCloudConfig());
  const [showCloudSetup, setShowCloudSetup] = useState(false);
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

  // Player Modal states (auto-opens via /?watch=<token>, /watch?v=<token>, /?vlog=<id>, or /vlogs/:vlogId)
  const [activeVlog, setActiveVlog] = useState<VlogEntry | null>(
    () => resolveInitialWatchState(initialVlogId).active
  );
  const [missingSharedNotice, setMissingSharedNotice] = useState<boolean>(
    () => resolveInitialWatchState(initialVlogId).missing
  );
  const [modalVideoUrl, setModalVideoUrl] = useState<string | null>(null);
  const [modalDims, setModalDims] = useState<VideoDimensions | null>(null);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const prompterBoxRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Public visitors only see published/default vlogs; owner sees local drafts too
  const allVlogs = ownerUnlocked ? [...userVlogs, ...DEFAULT_VLOGS] : DEFAULT_VLOGS;
  const visibleVlogs =
    filter === "all" ? allVlogs : allVlogs.filter((v) => v.kind === filter);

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

  useEffect(() => {
    return () => {
      if (modalVideoUrl) URL.revokeObjectURL(modalVideoUrl);
    };
  }, [modalVideoUrl]);

  // Hydrate recorded IndexedDB clip when modal opens (including direct shared links)
  useEffect(() => {
    if (!activeVlog?.hasLocalBlob) return;
    let cancelled = false;
    getVideoBlob(activeVlog.id).then((blob) => {
      if (!cancelled && blob) {
        setModalVideoUrl(URL.createObjectURL(blob));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeVlog?.id, activeVlog?.hasLocalBlob]);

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
    if (pixelAudio.enabled) {
      pixelAudio.startAmbientLoop();
    }
  };

  const handleUnlockAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const hashed = await sha256Hex(pinInput.trim());
    if (hashed === OWNER_PIN_HASH) {
      unlockSession();
    } else {
      pixelAudio.error();
      setAuthError("Incorrect owner password.");
    }
  };

  const unlockSession = () => {
    pixelAudio.ship();
    setOwnerUnlocked(true);
    setShowLockPrompt(false);
    setPinInput("");
    setTab("studio");
  };

  const lockSession = () => {
    pixelAudio.tick();
    stopCamera();
    setOwnerUnlocked(false);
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
      pixelAudio.stopAmbientLoop();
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
        "Camera or mic permission denied/unavailable. You can still write a vlog, upload a clip, or link a video."
      );
      if (pixelAudio.enabled) pixelAudio.startAmbientLoop();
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

  const buildPublicShareUrl = (vlog: VlogEntry, overrideVideoUrl?: string): string => {
    const videoUrl = overrideVideoUrl ?? vlog.externalVideoUrl;
    if (videoUrl || vlog.kind === "written") {
      const token = encodeSharedVlog({
        t: vlog.title,
        c: vlog.category,
        d: vlog.date,
        du: vlog.duration,
        s: vlog.script,
        u: videoUrl,
      });
      return `${window.location.origin}/?watch=${token}`;
    }
    return `${window.location.origin}/?vlog=${encodeURIComponent(vlog.id)}`;
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerUnlocked) return;
    setUploadErr(null);

    const cleanTitle = title.trim();
    const cleanScript = script.trim();
    if (!cleanTitle || (!cleanScript && !recordedBlob && !externalUrl.trim())) {
      pixelAudio.error();
      setPublishNotice("Add a title and either write a vlog script or attach/record video.");
      return;
    }

    const id = `vlog-${Date.now()}`;
    let cloudVideoUrl = externalUrl.trim() || undefined;

    if (recordedBlob && !cloudVideoUrl && isCloudConfigured(cloudCfg)) {
      try {
        setUploadPct(0);
        cloudVideoUrl = await uploadVideoToCloud(recordedBlob, cloudCfg, (pct) =>
          setUploadPct(pct)
        );
      } catch (err) {
        setUploadPct(null);
        pixelAudio.error();
        setUploadErr(
          err instanceof Error ? err.message : "Could not upload video to cloud."
        );
        return;
      } finally {
        setUploadPct(null);
      }
    }

    const hasVideo = Boolean(recordedBlob || cloudVideoUrl);
    const nextNum = allVlogs.length + 1;
    const episodeLabel = `EP.${String(nextNum).padStart(2, "0")}`;

    if (recordedBlob) {
      await saveVideoBlob(id, recordedBlob);
    }

    const entry: VlogEntry = {
      id,
      episode: episodeLabel,
      title: cleanTitle,
      category: category.trim() || "Devlog",
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      duration: recordedBlob
        ? recSeconds > 0
          ? formatSeconds(recSeconds)
          : "VIDEO"
        : cloudVideoUrl
        ? "VIDEO"
        : `${Math.max(1, Math.ceil(cleanScript.split(/\s+/).length / 130))} min read`,
      script:
        cleanScript ||
        "Recorded video episode — no additional written script attached.",
      kind: hasVideo ? "video" : "written",
      hasLocalBlob: Boolean(recordedBlob),
      externalVideoUrl: cloudVideoUrl,
    };

    const nextList = [entry, ...userVlogs];
    setUserVlogs(nextList);
    saveVlogList(nextList);

    const shareUrl = buildPublicShareUrl(entry);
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
      cloudVideoUrl || entry.kind === "written"
        ? `Published ${episodeLabel}! Public watch link generated & copied.`
        : `Saved ${episodeLabel} locally. Connect Cloud Upload to share video clips publicly across devices.`
    );
    pixelAudio.ship();
    setTab("feed");
  };

  const openVlog = (vlog: VlogEntry) => {
    pixelAudio.blip(520);
    if (modalVideoUrl) {
      URL.revokeObjectURL(modalVideoUrl);
      setModalVideoUrl(null);
    }
    setModalDims(null);
    setActiveVlog(vlog);
  };

  const shareVlogLink = async (vlog: VlogEntry) => {
    setUploadErr(null);
    let targetVlog = vlog;

    // If sharing a local video recording and Cloud is configured, upload first so the link works for anyone
    if (vlog.hasLocalBlob && !vlog.externalVideoUrl && ownerUnlocked) {
      if (isCloudConfigured(cloudCfg)) {
        const blob = await getVideoBlob(vlog.id);
        if (blob) {
          try {
            setUploadPct(0);
            const cdnUrl = await uploadVideoToCloud(blob, cloudCfg, (pct) =>
              setUploadPct(pct)
            );
            targetVlog = { ...vlog, externalVideoUrl: cdnUrl };
            const updated = userVlogs.map((v) =>
              v.id === vlog.id ? targetVlog : v
            );
            setUserVlogs(updated);
            saveVlogList(updated);
            if (activeVlog?.id === vlog.id) {
              setActiveVlog(targetVlog);
            }
          } catch (err) {
            setUploadPct(null);
            pixelAudio.error();
            setUploadErr(
              err instanceof Error ? err.message : "Cloud upload failed."
            );
            return;
          } finally {
            setUploadPct(null);
          }
        }
      } else {
        setShowCloudSetup(true);
        setPublishNotice(
          "Configure free Cloudinary Cloud Name + Unsigned Preset in Owner Studio so recorded clips play on everyone's link."
        );
      }
    }

    const shareUrl = buildPublicShareUrl(targetVlog);
    setGeneratedLink(shareUrl);
    pixelAudio.blip(620);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${targetVlog.episode}: ${targetVlog.title}`,
          text: targetVlog.script.slice(0, 120),
          url: shareUrl,
        });
        setSharedId(targetVlog.id);
        window.setTimeout(() => setSharedId(null), 2200);
        return;
      } catch {
        // Fallback cleanly to clipboard copy
      }
    }
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setSharedId(targetVlog.id);
    window.setTimeout(() => setSharedId(null), 2200);
  };

  const deleteVlog = async (id: string) => {
    if (!ownerUnlocked) return;
    pixelAudio.tick();
    await deleteVideoBlob(id);
    const updated = userVlogs.filter((v) => v.id !== id);
    setUserVlogs(updated);
    saveVlogList(updated);
    if (activeVlog?.id === id) {
      setActiveVlog(null);
    }
  };

  const copyPublishSnippet = (vlog: VlogEntry) => {
    const slug = `${vlog.episode.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${vlog.id}`;
    const snippet: VlogEntry = {
      id: vlog.id,
      episode: vlog.episode,
      title: vlog.title,
      category: vlog.category,
      date: vlog.date,
      duration: vlog.duration,
      kind: vlog.kind,
      isDefault: true,
      externalVideoUrl: vlog.externalVideoUrl || (vlog.hasLocalBlob ? `/vlogs/${slug}.webm` : undefined),
      script: vlog.script,
    };
    navigator.clipboard?.writeText(JSON.stringify(snippet, null, 2)).catch(() => {});
    pixelAudio.blip(640);
    setCopiedId(vlog.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <section
      id="vlogs"
      className={`${
        standalone ? "pt-24 sm:pt-28 pb-20 min-h-[82vh]" : "py-16 md:py-24"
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
                ? "Owner session unlocked. Write scripts, record clips via camera/mic, and publish episodes."
                : "Short engineering build logs, architecture walkthroughs, and hackathon stories."}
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
                title="Owner login to write & record vlogs"
                className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-muted hover:text-px-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-px-accent" />
                <span>Owner</span>
              </button>
            )}
          </div>
        </div>

        {/* Owner Authentication Panel (always asks for owner password) */}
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
                className="px-btn px-4 py-2 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase cursor-pointer"
              >
                Unlock
              </button>
            </div>
            {authError && (
              <p className="font-mono text-[11px] text-px-accent font-semibold">{authError}</p>
            )}
          </form>
        )}

        {/* Controls Bar: Studio tab ONLY renders when standalone AND ownerUnlocked */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 font-mono text-xs">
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
              EPISODES ({allVlogs.length})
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

                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.tick();
                    setShowCloudSetup((s) => !s);
                  }}
                  className={`px-3 py-2 border-2 border-px-border font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    isCloudConfigured(cloudCfg)
                      ? "bg-px-surface text-px-ok"
                      : "bg-px-surface text-px-amber"
                  }`}
                  title="Configure cloud video hosting for public share links"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>
                    {isCloudConfigured(cloudCfg) ? "CLOUD READY" : "SETUP CLOUD"}
                  </span>
                </button>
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
            <span>
              &gt; That shared episode link was not found in the public catalog yet.
            </span>
            <button
              type="button"
              onClick={() => setMissingSharedNotice(false)}
              className="text-px-muted hover:text-px-ink cursor-pointer ml-3 shrink-0"
            >
              [X]
            </button>
          </div>
        )}

        {ownerUnlocked && showCloudSetup && (
          <div className="px-box-sm p-4 sm:p-5 mb-6 bg-px-surface space-y-3">
            <div className="flex items-center justify-between gap-2 font-mono text-xs font-bold">
              <span className="inline-flex items-center gap-2 text-px-ink">
                <Cloud className="w-4 h-4 text-px-accent" />
                CLOUD VIDEO HOSTING (CLOUDINARY UNSIGNED PRESET)
              </span>
              <button
                type="button"
                onClick={() => setShowCloudSetup(false)}
                className="text-px-muted hover:text-px-ink cursor-pointer"
              >
                [CLOSE]
              </button>
            </div>
            <p className="font-mono text-[11px] text-px-muted leading-relaxed">
              To let anyone watch videos you record or upload on your shared website link, add your free Cloudinary{" "}
              <span className="text-px-ink font-semibold">Cloud Name</span> and{" "}
              <span className="text-px-ink font-semibold">Unsigned Upload Preset</span> (Settings &rarr; Upload &rarr; Add upload preset &rarr; Signing mode: Unsigned).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-xs">
              <input
                type="text"
                value={cloudCfg.cloudName}
                onChange={(e) => {
                  const next = { ...cloudCfg, cloudName: e.target.value };
                  setCloudCfg(next);
                  saveCloudConfig(next);
                }}
                placeholder="Cloud Name (e.g. demo123)"
                className="px-3 py-2 border-2 border-px-border bg-px-bg text-px-ink focus:outline-none"
              />
              <input
                type="text"
                value={cloudCfg.uploadPreset}
                onChange={(e) => {
                  const next = { ...cloudCfg, uploadPreset: e.target.value };
                  setCloudCfg(next);
                  saveCloudConfig(next);
                }}
                placeholder="Unsigned Upload Preset"
                className="px-3 py-2 border-2 border-px-border bg-px-bg text-px-ink focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  pixelAudio.blip(600);
                  saveCloudConfig(cloudCfg);
                  setShowCloudSetup(false);
                }}
                className="px-btn px-4 py-2 bg-px-ink text-px-bg font-bold uppercase cursor-pointer"
              >
                Save Config
              </button>
            </div>
          </div>
        )}

        {uploadPct !== null && (
          <div className="mb-6 p-3 border-2 border-px-border bg-px-surface font-mono text-xs">
            <div className="flex items-center justify-between mb-1.5 font-bold text-px-ink">
              <span>UPLOADING VIDEO TO CLOUD...</span>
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
                SHAREABLE WEBSITE LINK GENERATED (COPIED):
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

        {/* TAB 1: EPISODES FEED */}
        {tab === "feed" || !ownerUnlocked ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visibleVlogs.length === 0 ? (
              <div className="md:col-span-3 px-box p-10 text-center font-mono text-xs text-px-muted">
                No {filter} episodes published yet.
              </div>
            ) : (
              visibleVlogs.map((vlog) => (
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
                        title="Copy direct shareable vlog link"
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
              ))
            )}
          </div>
        ) : (
          /* TAB 2: OWNER-ONLY WRITE + RECORD STUDIO */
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
                          Record live via camera/mic, upload a file, or write a script. Frame auto-fits any video aspect ratio.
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
                      download={`${(title.trim() || "juber-vlog").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webm`}
                      className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-ink font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.WEBM</span>
                    </a>
                  )}
                </div>

                <div>
                  <label className="font-mono text-[10px] uppercase text-px-muted block mb-1">
                    Or Paste Hosted Video URL (/vlogs/ep.webm, YouTube, Loom — Optional)
                  </label>
                  <input
                    type="text"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://... or /vlogs/ep-04.webm"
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
                  {isCloudConfigured(cloudCfg)
                    ? "Auto-uploads video & generates a public watch link"
                    : "Saves locally (or paste URL / configure Cloud for public links)"}
                </span>
                <button
                  type="submit"
                  disabled={uploadPct !== null}
                  className="px-btn px-5 py-2.5 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                >
                  {uploadPct !== null ? `Uploading ${uploadPct}%...` : "Publish & Share Link"}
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
              {(modalVideoUrl || isDirectVideoSrc(activeVlog.externalVideoUrl)) && (
                <div className="border-b-2 border-px-border">
                  <AdaptiveVideoFrame
                    key={modalVideoUrl || activeVlog.externalVideoUrl}
                    src={modalVideoUrl || activeVlog.externalVideoUrl}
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

                {ownerUnlocked && !activeVlog.isDefault && activeVlog.hasLocalBlob && !activeVlog.externalVideoUrl && (
                  <div className="mb-5 p-3 border-2 border-px-hairline bg-px-alt font-mono text-[11px] text-px-muted leading-relaxed">
                    <span className="text-px-ink font-bold">PUBLIC SHARE NOTE:</span>{" "}
                    Clips recorded in-browser live only in this browser until deployed. Click{" "}
                    <span className="text-px-ink font-semibold">Download .WEBM</span> (place in{" "}
                    <code className="text-px-ink">public/vlogs/</code>) +{" "}
                    <span className="text-px-ink font-semibold">Copy Snippet</span> (add to{" "}
                    <code className="text-px-ink">DEFAULT_VLOGS</code>) so anyone opening the{" "}
                    <span className="text-px-accent font-semibold">Share Link</span> can watch it.
                  </div>
                )}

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
                    {ownerUnlocked && modalVideoUrl && (
                      <a
                        href={modalVideoUrl}
                        download={`${activeVlog.episode.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${activeVlog.id}.webm`}
                        className="px-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-px-surface text-px-ink font-mono text-xs font-bold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download .WEBM</span>
                      </a>
                    )}
                    {ownerUnlocked && !activeVlog.isDefault && (
                      <>
                        <button
                          type="button"
                          onClick={() => copyPublishSnippet(activeVlog)}
                          className="px-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-px-surface text-px-ink font-mono text-xs font-bold cursor-pointer"
                        >
                          {copiedId === activeVlog.id ? (
                            <Check className="w-3.5 h-3.5 text-px-ok" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === activeVlog.id ? "Copied JSON" : "Copy Snippet"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteVlog(activeVlog.id)}
                          className="px-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-px-surface text-px-accent font-mono text-xs font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </>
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
