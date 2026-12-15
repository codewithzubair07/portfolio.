// Client for self-hosted Node + SQLite backend with seamless static JSON fallback on Vercel CDN

export interface VlogEntry {
  id: string;
  episode: string;
  title: string;
  category: string;
  date: string;
  duration: string;
  script: string;
  kind: "video" | "written";
  externalVideoUrl?: string;
}

export interface WritingEntry {
  id: string;
  number: string;
  title: string;
  highlight: string;
  category: string;
  date: string;
  readTime: string;
  excerpt: string;
  linkedinUrl?: string;
  images?: string[];
  imageUrl?: string;
}

const OWNER_PIN_HASH =
  (import.meta.env.VITE_OWNER_PIN_HASH as string | undefined)?.trim().toLowerCase() ||
  "d54b9bf4320c16608bb8f931b89d6e1e7146b5d8debac36c8123c2f395e980db";

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "";
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get("content-type") || "";
  return res.ok && ct.includes("application/json");
}

export async function isLocalBackendAvailable(): Promise<boolean> {
  try {
    const res = await fetch("/api/health");
    if (!isJsonResponse(res)) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function verifyOwnerPassword(password: string): Promise<{
  ok: boolean;
  backendWritable: boolean;
}> {
  try {
    const res = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "x-owner-password": password },
    });
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      return { ok: res.ok, backendWritable: true };
    }
  } catch {
    // Fallback below on static CDN host (e.g. Vercel without Node backend)
  }

  const hash = await sha256Hex(password.trim());
  return { ok: hash === OWNER_PIN_HASH, backendWritable: false };
}

export async function fetchPublicVlogs(): Promise<VlogEntry[]> {
  try {
    const res = await fetch("/api/vlogs");
    if (isJsonResponse(res)) {
      const data = (await res.json()) as { vlogs?: VlogEntry[] };
      if (Array.isArray(data.vlogs)) return data.vlogs;
    }
  } catch {
    // Fall back cleanly to static Vercel catalog
  }

  const staticRes = await fetch("/data/vlogs.json");
  if (!staticRes.ok) throw new Error("Failed loading vlogs catalog");
  const list = (await staticRes.json()) as VlogEntry[];
  return Array.isArray(list) ? list : [];
}

export async function fetchSingleVlog(id: string): Promise<VlogEntry | null> {
  try {
    const res = await fetch(`/api/vlogs/${encodeURIComponent(id)}`);
    if (isJsonResponse(res)) {
      const data = (await res.json()) as { vlog?: VlogEntry };
      if (data.vlog) return data.vlog;
    }
  } catch {
    // Fall back to static catalog
  }

  const list = await fetchPublicVlogs();
  return list.find((v) => v.id === id) || null;
}

export function uploadVlogVideoToServer(
  fileOrBlob: Blob,
  ownerPassword: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const ext = fileOrBlob.type.includes("mp4")
      ? "mp4"
      : fileOrBlob.type.includes("quicktime")
      ? "mov"
      : fileOrBlob.type.includes("ogg")
      ? "ogg"
      : "webm";

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/vlogs/upload?ext=${ext}`);
    xhr.setRequestHeader("x-owner-password", ownerPassword);
    xhr.setRequestHeader("Content-Type", fileOrBlob.type || "application/octet-stream");

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { videoUrl?: string };
          if (data.videoUrl) {
            resolve(data.videoUrl);
            return;
          }
          reject(new Error("Upload completed without video URL."));
        } catch {
          reject(new Error("Static host cannot save files directly. Record locally with 'npm run dev' and git push."));
        }
      } else if (xhr.status === 401) {
        reject(new Error("Unauthorized owner password."));
      } else {
        reject(new Error(`Upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error uploading video."));
    xhr.send(fileOrBlob);
  });
}

export async function createVlogOnServer(
  payload: {
    title: string;
    category: string;
    duration: string;
    script: string;
    externalVideoUrl?: string;
  },
  ownerPassword: string
): Promise<VlogEntry> {
  const res = await fetch("/api/vlogs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-owner-password": ownerPassword,
    },
    body: JSON.stringify(payload),
  });
  if (!isJsonResponse(res)) {
    throw new Error("Publishing requires running 'npm run dev' locally, then git push to deploy to Vercel.");
  }
  const data = (await res.json()) as { vlog: VlogEntry };
  return data.vlog;
}

export async function deleteVlogOnServer(
  id: string,
  ownerPassword: string
): Promise<void> {
  const res = await fetch(`/api/vlogs/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "x-owner-password": ownerPassword },
  });
  if (!res.ok) throw new Error("Delete requires local server ('npm run dev') and git push.");
}

export async function fetchPublicWritings(): Promise<WritingEntry[]> {
  try {
    const res = await fetch("/api/writings", { cache: "no-store" });
    if (isJsonResponse(res)) {
      const data = (await res.json()) as { writings?: WritingEntry[] };
      if (Array.isArray(data.writings)) return data.writings.slice(0, 3);
    }
  } catch {
    // Fall back below on Vercel
  }

  try {
    const liveRes = await fetch("/api/publish-writing?writings=1", { cache: "no-store" });
    if (isJsonResponse(liveRes)) {
      const data = (await liveRes.json()) as { writings?: WritingEntry[] };
      if (Array.isArray(data.writings)) return data.writings.slice(0, 3);
    }
  } catch {
    // Fall back cleanly to static Vercel catalog
  }

  const staticRes = await fetch("/data/writings.json", { cache: "no-store" });
  if (!staticRes.ok) return [];
  const list = (await staticRes.json()) as WritingEntry[];
  return Array.isArray(list) ? list.slice(0, 3) : [];
}

export interface PublishWritingResult {
  ok: boolean;
  postedToLinkedIn: boolean;
  linkedinPostUrl: string;
  shareIntentUrl?: string;
  writing: WritingEntry;
}

export interface PublishIntegrationStatus {
  githubConfigured: boolean;
  linkedinConfigured: boolean;
}

export async function fetchPublishStatus(): Promise<PublishIntegrationStatus> {
  try {
    const res = await fetch("/api/publish-writing");
    if (isJsonResponse(res)) {
      const data = (await res.json()) as Partial<PublishIntegrationStatus>;
      return {
        githubConfigured: Boolean(data.githubConfigured),
        linkedinConfigured: Boolean(data.linkedinConfigured),
      };
    }
  } catch {
    // Ignore
  }
  return { githubConfigured: false, linkedinConfigured: false };
}

export async function publishWritingAndLinkedIn(
  payload: {
    title: string;
    category: string;
    excerpt: string;
    linkedinUrl?: string;
    autoPostLinkedIn?: boolean;
    images?: string[];
  },
  ownerPassword: string
): Promise<PublishWritingResult> {
  const res = await fetch("/api/publish-writing", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-owner-password": ownerPassword,
    },
    body: JSON.stringify(payload),
  });
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    throw new Error("Publishing API unreachable.");
  }
  const data = (await res.json()) as PublishWritingResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || "Failed publishing post.");
  }
  return data;
}

export async function createWritingOnServer(
  payload: {
    title: string;
    highlight?: string;
    category: string;
    excerpt: string;
    linkedinUrl?: string;
    images?: string[];
  },
  ownerPassword: string
): Promise<WritingEntry> {
  const res = await fetch("/api/writings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-owner-password": ownerPassword,
    },
    body: JSON.stringify(payload),
  });
  if (!isJsonResponse(res)) {
    throw new Error("Syncing posts requires running 'npm run dev' locally, then git push to update Vercel.");
  }
  const data = (await res.json()) as { writing: WritingEntry };
  return data.writing;
}

export async function deleteWritingOnServer(
  id: string,
  ownerPassword: string,
  meta?: { title?: string; linkedinUrl?: string }
): Promise<{ deleted: boolean; writings?: WritingEntry[] }> {
  const params = new URLSearchParams({ id });
  if (meta?.title) params.set("title", meta.title);
  if (meta?.linkedinUrl) params.set("linkedinUrl", meta.linkedinUrl);

  const res = await fetch(`/api/publish-writing?${params.toString()}`, {
    method: "DELETE",
    headers: {
      "x-owner-password": ownerPassword,
    },
  });
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    throw new Error("Delete API unreachable.");
  }
  const data = (await res.json()) as {
    deleted?: boolean;
    writings?: WritingEntry[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "Failed deleting post.");
  }
  return {
    deleted: Boolean(data.deleted),
    writings: Array.isArray(data.writings) ? data.writings : undefined,
  };
}

export async function updateWritingOnServer(
  payload: {
    id: string;
    originalTitle?: string;
    title: string;
    category: string;
    excerpt: string;
    linkedinUrl?: string;
    images?: string[];
  },
  ownerPassword: string
): Promise<{ writing: WritingEntry; writings?: WritingEntry[] }> {
  const res = await fetch("/api/publish-writing", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-owner-password": ownerPassword,
    },
    body: JSON.stringify(payload),
  });
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    throw new Error("Update API unreachable.");
  }
  const data = (await res.json()) as {
    writing?: WritingEntry;
    writings?: WritingEntry[];
    error?: string;
  };
  if (!res.ok || !data.writing) {
    throw new Error(data.error || "Failed updating post.");
  }
  return {
    writing: data.writing,
    writings: Array.isArray(data.writings) ? data.writings : undefined,
  };
}
