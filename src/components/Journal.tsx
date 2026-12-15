import React, { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  Clock,
  Calendar,
  X,
  FileText,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  ImagePlus,
  Pencil,
  Save,
} from "lucide-react";
import {
  type WritingEntry,
  type PublishIntegrationStatus,
  verifyOwnerPassword,
  fetchPublicWritings,
  fetchPublishStatus,
  publishWritingAndLinkedIn,
  updateWritingOnServer,
  deleteWritingOnServer,
} from "../utils/portfolioApi";
import { pixelAudio } from "../utils/pixelAudio";

const LINKEDIN_PROFILE_URL = "https://www.linkedin.com/in/juber-quraishi-362215319";
const MAX_POST_IMAGES = 4;

function getEntryImages(entry: WritingEntry): string[] {
  if (Array.isArray(entry.images) && entry.images.length > 0) {
    return entry.images.filter(Boolean);
  }
  return entry.imageUrl ? [entry.imageUrl] : [];
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === "image/png" && file.size < 250000 ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outType, 0.84));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

interface PostImagePickerProps {
  images: string[];
  onChange: React.Dispatch<React.SetStateAction<string[]>>;
  onError?: (msg: string) => void;
}

const PostImagePicker: React.FC<PostImagePickerProps> = ({ images, onChange, onError }) => {
  const [urlInput, setUrlInput] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const remaining = MAX_POST_IMAGES - images.length;
    if (remaining <= 0) {
      pixelAudio.error();
      onError?.(`Maximum ${MAX_POST_IMAGES} pictures per post.`);
      return;
    }
    try {
      const processed = await Promise.all(
        files.slice(0, remaining).map((file) => compressImageToDataUrl(file))
      );
      pixelAudio.tick();
      onChange((prev) => [...prev, ...processed].slice(0, MAX_POST_IMAGES));
    } catch {
      pixelAudio.error();
      onError?.("Could not process one of the selected images.");
    }
  };

  const addUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (images.length >= MAX_POST_IMAGES) {
      pixelAudio.error();
      onError?.(`Maximum ${MAX_POST_IMAGES} pictures per post.`);
      return;
    }
    pixelAudio.tick();
    onChange((prev) => [...prev, trimmed]);
    setUrlInput("");
  };

  return (
    <div className="p-3 border-2 border-px-hairline bg-px-surface space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-bold text-px-ink uppercase">
          Pictures ({images.length}/{MAX_POST_IMAGES})
        </span>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              pixelAudio.tick();
              inputRef.current?.click();
            }}
            disabled={images.length >= MAX_POST_IMAGES}
            className="px-btn inline-flex items-center gap-1.5 px-2.5 py-1 bg-px-bg text-px-ink font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            <ImagePlus className="w-3.5 h-3.5 text-px-accent" />
            <span>Upload Image</span>
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Or paste an image URL (https://...)"
          className="flex-1 px-2.5 py-1.5 border border-px-hairline focus:border-px-border bg-px-bg font-mono text-[11px] text-px-ink focus:outline-none"
        />
        <button
          type="button"
          onClick={addUrl}
          disabled={!urlInput.trim() || images.length >= MAX_POST_IMAGES}
          className="px-2.5 py-1 border border-px-border bg-px-alt hover:bg-px-ink hover:text-px-bg font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
        >
          Add
        </button>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {images.map((imgSrc, idx) => (
            <div
              key={`${idx}-${imgSrc.slice(0, 32)}`}
              className="relative aspect-square border-2 border-px-border bg-px-bg overflow-hidden group"
            >
              <img
                src={imgSrc}
                alt={`Attachment ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  pixelAudio.tick();
                  onChange((prev) => prev.filter((_, i) => i !== idx));
                }}
                aria-label={`Remove image ${idx + 1}`}
                className="absolute top-1 right-1 p-0.5 bg-px-ink text-px-bg border border-px-border hover:bg-px-accent cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const Journal: React.FC = () => {
  const [entries, setEntries] = useState<WritingEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeArticle, setActiveArticle] = useState<WritingEntry | null>(null);

  // Owner LinkedIn Publisher state
  const [ownerPassword, setOwnerPassword] = useState<string | null>(null);
  const ownerUnlocked = ownerPassword !== null;
  const [showLock, setShowLock] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [showSyncForm, setShowSyncForm] = useState(false);

  const [status, setStatus] = useState<PublishIntegrationStatus | null>(null);
  const [postTitle, setPostTitle] = useState("");
  const [postCategory, setPostCategory] = useState("LinkedIn Post");
  const [postUrl, setPostUrl] = useState("");
  const [postText, setPostText] = useState("");
  const [postImages, setPostImages] = useState<string[]>([]);
  const [autoPostLinkedIn, setAutoPostLinkedIn] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [feedFeedback, setFeedFeedback] = useState<string | null>(null);
  const [shareIntentUrl, setShareIntentUrl] = useState<string | null>(null);

  // Edit Post modal state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("LinkedIn Post");
  const [editUrl, setEditUrl] = useState("");
  const [editText, setEditText] = useState("");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchPublicWritings()
      .then((list) => {
        if (!cancelled) {
          setEntries(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const entered = pinInput.trim();
    if (!entered) return;
    try {
      const result = await verifyOwnerPassword(entered);
      if (result.ok) {
        pixelAudio.ship();
        setOwnerPassword(entered);
        setShowLock(false);
        setPinInput("");
        setShowSyncForm(true);
        fetchPublishStatus().then(setStatus);
      } else {
        pixelAudio.error();
        setAuthError("Incorrect owner password.");
      }
    } catch {
      pixelAudio.error();
      setAuthError("Could not verify owner password.");
    }
  };

  const closeModal = () => {
    setActiveArticle(null);
    setIsEditing(false);
    setEditError(null);
  };

  const openArticleReader = (entry: WritingEntry) => {
    pixelAudio.blip(520);
    setIsEditing(false);
    setEditError(null);
    setActiveArticle(entry);
  };

  const startEditing = (entry: WritingEntry) => {
    pixelAudio.tick();
    setActiveArticle(entry);
    setEditTitle(entry.title);
    setEditCategory(entry.category || "LinkedIn Post");
    setEditUrl(entry.linkedinUrl || "");
    setEditText(entry.excerpt);
    setEditImages(getEntryImages(entry));
    setEditError(null);
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerPassword || !activeArticle || savingEdit) return;
    setEditError(null);

    if (!editTitle.trim() || !editText.trim()) {
      pixelAudio.error();
      setEditError("Post headline and body are required.");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await updateWritingOnServer(
        {
          id: activeArticle.id,
          originalTitle: activeArticle.title,
          title: editTitle.trim(),
          category: editCategory,
          excerpt: editText.trim(),
          linkedinUrl: editUrl.trim() || undefined,
          images: editImages,
        },
        ownerPassword
      );
      if (res.writings) {
        setEntries(res.writings);
      } else {
        setEntries((prev) =>
          prev.map((item) => (item.id === activeArticle.id ? res.writing : item))
        );
      }
      setActiveArticle(res.writing);
      setIsEditing(false);
      pixelAudio.ship();
      setFeedFeedback("Post updated! Changes & LinkedIn link synced live.");
    } catch (err) {
      pixelAudio.error();
      setEditError(err instanceof Error ? err.message : "Could not save edits.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerPassword) return;
    setSyncMsg(null);
    setShareIntentUrl(null);

    if (!postTitle.trim() || !postText.trim()) {
      pixelAudio.error();
      setSyncMsg("Enter both a headline and your post content.");
      return;
    }

    setPublishing(true);
    try {
      const result = await publishWritingAndLinkedIn(
        {
          title: postTitle.trim(),
          category: postCategory,
          excerpt: postText.trim(),
          linkedinUrl: postUrl.trim() || undefined,
          autoPostLinkedIn,
          images: postImages,
        },
        ownerPassword
      );
      setEntries((prev) => [result.writing, ...prev].slice(0, 3));
      setPostTitle("");
      setPostText("");
      setPostUrl("");
      setPostImages([]);
      pixelAudio.ship();

      if (result.postedToLinkedIn) {
        setSyncMsg(
          "Posted to LinkedIn AND queued website update (live in ~20s)!"
        );
      } else {
        setSyncMsg(
          "Saved to website! Add LINKEDIN_ACCESS_TOKEN on Vercel for 1-click auto-posting, or open pre-filled LinkedIn below:"
        );
        if (result.shareIntentUrl) {
          setShareIntentUrl(result.shareIntentUrl);
        }
      }
    } catch (err) {
      pixelAudio.error();
      setSyncMsg(err instanceof Error ? err.message : "Failed publishing post.");
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = async (entry: WritingEntry) => {
    if (!ownerPassword || deletingId) return;
    pixelAudio.tick();
    setFeedFeedback(null);
    setDeletingId(entry.id);
    try {
      const res = await deleteWritingOnServer(entry.id, ownerPassword, {
        title: entry.title,
        linkedinUrl: entry.linkedinUrl,
      });
      if (res.writings) {
        setEntries(res.writings);
      } else {
        setEntries((prev) =>
          prev
            .filter((e) => e.id !== entry.id)
            .map((item, idx) => ({
              ...item,
              number: String(idx + 1).padStart(2, "0"),
            }))
        );
      }
      if (activeArticle?.id === entry.id) setActiveArticle(null);
      pixelAudio.ship();
      setFeedFeedback("Post deleted! Website update queued (live in ~20s).");
    } catch (err) {
      pixelAudio.error();
      setFeedFeedback(err instanceof Error ? err.message : "Could not delete post.");
    } finally {
      setDeletingId(null);
    }
  };

  const visibleEntries = entries.slice(0, 3);

  return (
    <section id="journal" className="scroll-mt-16 py-16 md:py-24 border-b-2 border-px-border bg-px-surface">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 pb-8 border-b-2 border-px-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-px-ink text-px-bg">
                04
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-px-muted font-semibold">
                LinkedIn Posts &amp; Articles
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-px-ink tracking-tight uppercase">
              Writing &amp; LinkedIn
            </h2>
            <p className="text-sm sm:text-base text-px-muted mt-3 max-w-xl leading-relaxed">
              Posts and articles written once and published across my website and LinkedIn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <a
              href={LINKEDIN_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-btn inline-flex items-center gap-1.5 px-3.5 py-2 bg-px-bg text-px-ink font-mono text-xs font-bold uppercase"
            >
              <span>LinkedIn Profile</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>

            {ownerUnlocked ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.tick();
                    setShowSyncForm((s) => !s);
                  }}
                  className="px-btn inline-flex items-center gap-1.5 px-3.5 py-2 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Write &amp; Post</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.tick();
                    setOwnerPassword(null);
                    setShowSyncForm(false);
                  }}
                  className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-ink text-px-bg font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5 text-px-ok" />
                  <span>Lock</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  pixelAudio.tick();
                  setAuthError(null);
                  setShowLock((v) => !v);
                }}
                className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-bg text-px-muted hover:text-px-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-px-accent" />
                <span>Owner Sync</span>
              </button>
            )}
          </div>
        </div>

        {/* Owner Password Prompt */}
        {!ownerUnlocked && showLock && (
          <form
            onSubmit={handleUnlock}
            className="px-box-sm p-5 mb-8 max-w-md bg-px-bg space-y-3"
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
                className="flex-1 px-3 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
              />
              <button
                type="submit"
                className="px-btn px-4 py-2 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase cursor-pointer"
              >
                Unlock
              </button>
            </div>
            {authError && (
              <p className="font-mono text-[11px] text-px-accent font-semibold">
                {authError}
              </p>
            )}
          </form>
        )}

        {/* Owner Composer: Write Once -> Posts to LinkedIn + Updates Site */}
        {ownerUnlocked && showSyncForm && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            <form
              onSubmit={handlePublish}
              className="lg:col-span-7 px-box-sm p-5 bg-px-bg space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 font-mono text-xs font-bold text-px-ink uppercase">
                <span>Publish to Website &amp; LinkedIn</span>
                <span className="text-[10px] text-px-muted">
                  VERCEL SERVERLESS + GITHUB ACTION
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Post / Article Headline *"
                  className="sm:col-span-2 px-3 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
                />
                <select
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value)}
                  className="px-2.5 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
                >
                  <option value="LinkedIn Post">LinkedIn Post</option>
                  <option value="LinkedIn Article">LinkedIn Article</option>
                  <option value="Engineering Note">Engineering Note</option>
                </select>
              </div>
              <input
                type="url"
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="Optional custom URL (auto-filled when LinkedIn posts)"
                className="w-full px-3 py-2 border-2 border-px-hairline focus:border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
              />
              <textarea
                rows={6}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Write your LinkedIn post or article once here..."
                className="w-full px-3 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
              />

              {/* Attach Pictures (up to 4) */}
              <PostImagePicker
                images={postImages}
                onChange={setPostImages}
                onError={(msg) => setSyncMsg(msg)}
              />

              <label className="flex items-center gap-2 font-mono text-xs text-px-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoPostLinkedIn}
                  onChange={(e) => setAutoPostLinkedIn(e.target.checked)}
                  className="accent-px-accent w-3.5 h-3.5"
                />
                <span>Also publish directly to my LinkedIn profile</span>
              </label>

              {syncMsg && (
                <div className="p-2.5 border border-px-border bg-px-surface font-mono text-[11px] text-px-ink space-y-2">
                  <div>{syncMsg}</div>
                  {shareIntentUrl && (
                    <a
                      href={shareIntentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-px-accent text-px-accent-ink font-bold uppercase"
                    >
                      <span>Open Pre-Filled LinkedIn Post</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={publishing}
                  className="px-btn inline-flex items-center gap-2 px-5 py-2.5 bg-px-accent text-px-accent-ink font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{publishing ? "Publishing..." : "Publish Now"}</span>
                </button>
              </div>
            </form>

            {/* Vercel Integration Status Box */}
            <div className="lg:col-span-5 px-box-sm p-5 bg-px-bg space-y-3 font-mono text-xs">
              <div className="font-bold text-px-ink uppercase">
                VERCEL ENV CONFIGURATION
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="flex items-center justify-between p-2 border border-px-hairline bg-px-surface">
                  <span>GITHUB_TOKEN (Website Sync)</span>
                  <span
                    className={`font-bold inline-flex items-center gap-1 ${
                      status?.githubConfigured ? "text-px-ok" : "text-px-amber"
                    }`}
                  >
                    {status?.githubConfigured && <CheckCircle2 className="w-3 h-3" />}
                    {status?.githubConfigured ? "READY" : "SET IN VERCEL"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 border border-px-hairline bg-px-surface">
                  <span>LINKEDIN_ACCESS_TOKEN (Auto-Post)</span>
                  <span
                    className={`font-bold inline-flex items-center gap-1 ${
                      status?.linkedinConfigured ? "text-px-ok" : "text-px-amber"
                    }`}
                  >
                    {status?.linkedinConfigured && <CheckCircle2 className="w-3 h-3" />}
                    {status?.linkedinConfigured ? "READY" : "OPTIONAL / SET IN VERCEL"}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-px-muted leading-relaxed">
                Add <code className="text-px-ink">GITHUB_TOKEN</code> (required on Vercel so{" "}
                <code className="text-px-ink">/api/publish-writing</code> can commit to your repo) and{" "}
                <code className="text-px-ink">LINKEDIN_ACCESS_TOKEN</code> (for zero-click LinkedIn posting) in{" "}
                <span className="text-px-ink font-semibold">Vercel &rarr; Settings &rarr; Environment Variables</span>.
              </p>
            </div>
          </div>
        )}

        {feedFeedback && (
          <div className="mb-4 px-4 py-2.5 border-2 border-px-border bg-px-bg font-mono text-xs text-px-ink flex items-center justify-between gap-3">
            <span>{feedFeedback}</span>
            <button
              type="button"
              onClick={() => setFeedFeedback(null)}
              className="p-0.5 text-px-muted hover:text-px-ink cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Live LinkedIn Posts & Articles Feed */}
        <div className="border-2 border-px-border bg-px-bg divide-y-2 divide-px-border shadow-px">
          {loading ? (
            <div className="p-8 text-center font-mono text-xs text-px-muted">
              Loading LinkedIn posts...
            </div>
          ) : entries.length === 0 ? (
            <div className="p-8 sm:p-10 text-center font-mono text-xs text-px-muted space-y-3">
              <p className="text-px-ink font-bold">
                NO LINKEDIN POSTS PUBLISHED YET
              </p>
              <p className="max-w-md mx-auto leading-relaxed">
                Click <span className="text-px-ink font-semibold">Owner Sync</span> to write and publish your first post to both LinkedIn and your website.
              </p>
            </div>
          ) : (
            visibleEntries.map((entry) => {
              const entryImages = getEntryImages(entry);
              return (
                <div
                  key={entry.id}
                  onClick={() => openArticleReader(entry)}
                  className="w-full text-left p-4 sm:px-6 sm:py-5 hover:bg-px-alt transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer group"
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {entryImages.length > 0 ? (
                      <div className="relative w-20 h-16 sm:w-28 sm:h-20 border-2 border-px-border bg-px-surface shrink-0 overflow-hidden shadow-px-sm">
                        <img
                          src={entryImages[0]}
                          alt={entry.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {entryImages.length > 1 && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-px-ink text-px-bg font-mono text-[9px] font-bold">
                            +{entryImages.length - 1}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="font-display font-bold text-sm px-2.5 py-1.5 border-2 border-px-border bg-px-surface text-px-accent shrink-0">
                        {entry.number}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-px-muted mb-1">
                        <span className="font-bold text-px-accent">#{entry.number}</span>
                        <span>&bull;</span>
                        <span>{entry.category}</span>
                      </div>
                      <h3 className="font-display font-bold text-base sm:text-xl text-px-ink group-hover:text-px-accent transition-colors leading-snug">
                        {entry.title} {entry.highlight && <span>{entry.highlight}</span>}
                      </h3>
                      <p className="text-xs text-px-muted mt-1 line-clamp-2 leading-relaxed">
                        {entry.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 font-mono text-xs text-px-muted shrink-0">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {entry.readTime}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {entry.date}
                    </span>
                    {ownerUnlocked && (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditing(entry);
                          }}
                          title="Edit post & LinkedIn URL"
                          aria-label={`Edit ${entry.title}`}
                          className="w-8 h-8 border-2 border-px-border bg-px-surface text-px-ink hover:bg-px-ink hover:text-px-bg flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === entry.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(entry);
                          }}
                          title="Delete post from website"
                          aria-label={`Delete ${entry.title}`}
                          className="w-8 h-8 border-2 border-px-border bg-px-surface text-px-accent hover:bg-px-accent hover:text-px-accent-ink flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <a
                      href={entry.linkedinUrl || LINKEDIN_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        pixelAudio.tick();
                      }}
                      title="Open post on LinkedIn"
                      aria-label={`Open ${entry.title} on LinkedIn`}
                      className="w-8 h-8 border-2 border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink flex items-center justify-center transition-colors"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* LinkedIn Post / Article Reader & Editor Modal */}
      {activeArticle && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="px-box w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-xs font-bold">
              <span className="inline-flex items-center gap-2 text-px-ink">
                {isEditing ? (
                  <Pencil className="w-3.5 h-3.5 text-px-accent" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-px-accent" />
                )}
                {isEditing
                  ? `EDIT_LINKEDIN_${activeArticle.number}.MD`
                  : `LINKEDIN_${activeArticle.number}.MD`}
              </span>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 border border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
                aria-label="Close article"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveEdit} className="p-6 md:p-8 overflow-y-auto space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-px-muted font-bold mb-1">
                      Headline *
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Post / Article Headline"
                      className="w-full px-3 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-px-muted font-bold mb-1">
                      Category
                    </label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full px-2.5 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
                    >
                      <option value="LinkedIn Post">LinkedIn Post</option>
                      <option value="LinkedIn Video Post">LinkedIn Video Post</option>
                      <option value="LinkedIn Article">LinkedIn Article</option>
                      <option value="Engineering Note">Engineering Note</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-px-muted font-bold mb-1">
                    Connected LinkedIn Post URL
                  </label>
                  <input
                    type="url"
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/posts/... or https://lnkd.in/..."
                    className="w-full px-3 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
                  />
                  <p className="font-mono text-[10px] text-px-muted mt-1">
                    Paste your live LinkedIn post link here so &ldquo;View on LinkedIn&rdquo; opens this exact post.
                  </p>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-px-muted font-bold mb-1">
                    Post Content *
                  </label>
                  <textarea
                    rows={7}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    placeholder="Write or fix your post text..."
                    className="w-full px-3 py-2 border-2 border-px-border bg-px-surface font-mono text-xs text-px-ink focus:outline-none"
                  />
                </div>

                <PostImagePicker
                  images={editImages}
                  onChange={setEditImages}
                  onError={(msg) => setEditError(msg)}
                />

                {editError && (
                  <div className="p-2.5 border border-px-border bg-px-bg font-mono text-[11px] text-px-accent font-semibold">
                    {editError}
                  </div>
                )}

                <div className="border-t-2 border-px-hairline pt-4 flex flex-wrap justify-between items-center gap-3 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.tick();
                      setIsEditing(false);
                      setEditError(null);
                    }}
                    className="px-btn px-4 py-2 bg-px-surface text-px-ink font-bold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-btn inline-flex items-center gap-1.5 px-5 py-2 bg-px-accent text-px-accent-ink font-bold uppercase cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingEdit ? "Saving..." : "Save Changes"}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-6 md:p-8 overflow-y-auto">
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-px-muted uppercase tracking-wider mb-3">
                  <span className="text-px-accent font-bold">{activeArticle.category}</span>
                  <span>/</span>
                  <span>{activeArticle.date}</span>
                  <span>/</span>
                  <span>{activeArticle.readTime}</span>
                </div>

                <h3 className="font-display font-bold text-2xl sm:text-3xl text-px-ink leading-tight mb-5">
                  {activeArticle.title} {activeArticle.highlight}
                </h3>

                {getEntryImages(activeArticle).length > 0 && (
                  <div
                    className={`grid gap-3 mb-5 ${
                      getEntryImages(activeArticle).length === 1
                        ? "grid-cols-1"
                        : "grid-cols-1 sm:grid-cols-2"
                    }`}
                  >
                    {getEntryImages(activeArticle).map((src, idx) => (
                      <a
                        key={`${idx}-${src.slice(0, 32)}`}
                        href={src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block border-2 border-px-border bg-px-alt overflow-hidden hover:opacity-95 transition-opacity"
                      >
                        <img
                          src={src}
                          alt={`${activeArticle.title} attachment ${idx + 1}`}
                          className="w-full max-h-72 object-contain bg-px-surface"
                        />
                      </a>
                    ))}
                  </div>
                )}

                <div className="p-4 border-2 border-px-hairline bg-px-bg font-mono text-xs sm:text-sm text-px-ink leading-relaxed whitespace-pre-wrap mb-6">
                  {activeArticle.excerpt}
                </div>

                <div className="border-t-2 border-px-hairline pt-5 flex flex-wrap justify-between items-center gap-3 font-mono text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeArticle.linkedinUrl && (
                      <a
                        href={activeArticle.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-btn inline-flex items-center gap-1.5 px-3.5 py-2 bg-px-accent text-px-accent-ink font-bold uppercase"
                      >
                        <span>View on LinkedIn</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {ownerUnlocked && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditing(activeArticle)}
                          className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-ink font-bold cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === activeArticle.id}
                          onClick={() => handleDelete(activeArticle)}
                          className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-accent font-bold cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{deletingId === activeArticle.id ? "Deleting..." : "Delete"}</span>
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-btn px-4 py-2 bg-px-ink text-px-bg font-bold uppercase cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default Journal;
