import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import {
  type WritingEntry,
  type PublishIntegrationStatus,
  verifyOwnerPassword,
  fetchPublicWritings,
  fetchPublishStatus,
  publishWritingAndLinkedIn,
  deleteWritingOnServer,
} from "../utils/portfolioApi";
import { pixelAudio } from "../utils/pixelAudio";

const LINKEDIN_PROFILE_URL = "https://www.linkedin.com/in/juber-quraishi-362215319";

export const Journal: React.FC = () => {
  const [entries, setEntries] = useState<WritingEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAll, setShowAll] = useState<boolean>(false);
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
  const [autoPostLinkedIn, setAutoPostLinkedIn] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [shareIntentUrl, setShareIntentUrl] = useState<string | null>(null);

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
        },
        ownerPassword
      );
      setEntries((prev) => [result.writing, ...prev]);
      setPostTitle("");
      setPostText("");
      setPostUrl("");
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

  const handleDelete = async (id: string) => {
    if (!ownerPassword) return;
    pixelAudio.tick();
    try {
      await deleteWritingOnServer(id, ownerPassword);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      if (activeArticle?.id === id) setActiveArticle(null);
    } catch {
      pixelAudio.error();
    }
  };

  const visibleEntries = showAll ? entries : entries.slice(0, 3);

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
            visibleEntries.map((entry) => (
              <div
                key={entry.id}
                onClick={() => {
                  pixelAudio.blip(520);
                  setActiveArticle(entry);
                }}
                className="w-full text-left p-4 sm:px-6 sm:py-5 hover:bg-px-alt transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer group"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <span className="font-display font-bold text-sm px-2 py-1 border-2 border-px-border bg-px-surface text-px-accent shrink-0">
                    {entry.number}
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-px-muted mb-0.5">
                      {entry.category}
                    </div>
                    <h3 className="font-display font-bold text-base sm:text-xl text-px-ink group-hover:text-px-accent transition-colors">
                      {entry.title} {entry.highlight && <span>{entry.highlight}</span>}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 font-mono text-xs text-px-muted shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {entry.readTime}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {entry.date}
                  </span>
                  <span className="w-8 h-8 border-2 border-px-border bg-px-surface group-hover:bg-px-accent group-hover:text-px-accent-ink flex items-center justify-center transition-colors">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {entries.length > 3 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-px-muted">
            <span>
              Showing {visibleEntries.length} of {entries.length} recent LinkedIn posts
            </span>
            <button
              type="button"
              onClick={() => {
                pixelAudio.blip(showAll ? 440 : 620);
                setShowAll((prev) => !prev);
              }}
              className="px-btn px-3.5 py-2 bg-px-bg text-px-ink font-bold uppercase cursor-pointer"
            >
              {showAll ? "Show Latest 3" : `View All (${entries.length})`}
            </button>
          </div>
        )}
      </div>

      {/* LinkedIn Post / Article Reader Modal */}
      {activeArticle && (
        <div
          onClick={() => setActiveArticle(null)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="px-box w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-px-border bg-px-alt font-mono text-xs font-bold">
              <span className="inline-flex items-center gap-2 text-px-ink">
                <FileText className="w-3.5 h-3.5 text-px-accent" />
                LINKEDIN_{activeArticle.number}.MD
              </span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="p-1 border border-px-border bg-px-surface text-px-ink hover:bg-px-accent hover:text-px-accent-ink cursor-pointer"
                aria-label="Close article"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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

              <div className="p-4 border-2 border-px-hairline bg-px-bg font-mono text-xs sm:text-sm text-px-ink leading-relaxed whitespace-pre-wrap mb-6">
                {activeArticle.excerpt}
              </div>

              <div className="border-t-2 border-px-hairline pt-5 flex flex-wrap justify-between items-center gap-3 font-mono text-xs">
                <div className="flex items-center gap-2">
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
                    <button
                      type="button"
                      onClick={() => handleDelete(activeArticle.id)}
                      className="px-btn inline-flex items-center gap-1.5 px-3 py-2 bg-px-surface text-px-accent font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-btn px-4 py-2 bg-px-ink text-px-bg font-bold uppercase cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Journal;
