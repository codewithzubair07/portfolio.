// Helpers for encoding self-contained shareable vlog links and uploading videos to Cloudinary unsigned presets

export interface SharedVlogPayload {
  t: string;  // title
  c: string;  // category
  d: string;  // date
  du: string; // duration
  s: string;  // script / notes
  u?: string; // public video URL
}

export interface CloudConfig {
  cloudName: string;
  uploadPreset: string;
}

const CLOUD_CFG_KEY = "jq_vlog_cloud_cfg_v1";

export function loadCloudConfig(): CloudConfig {
  const envCloud = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || "";
  const envPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || "";
  if (envCloud && envPreset) {
    return { cloudName: envCloud, uploadPreset: envPreset };
  }
  try {
    const raw = localStorage.getItem(CLOUD_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudConfig>;
      return {
        cloudName: (parsed.cloudName || "").trim(),
        uploadPreset: (parsed.uploadPreset || "").trim(),
      };
    }
  } catch {
    // Ignore
  }
  return { cloudName: "", uploadPreset: "" };
}

export function saveCloudConfig(cfg: CloudConfig): void {
  try {
    localStorage.setItem(
      CLOUD_CFG_KEY,
      JSON.stringify({
        cloudName: cfg.cloudName.trim(),
        uploadPreset: cfg.uploadPreset.trim(),
      })
    );
  } catch {
    // Ignore
  }
}

export function isCloudConfigured(cfg: CloudConfig): boolean {
  return Boolean(cfg.cloudName.trim() && cfg.uploadPreset.trim());
}

export function encodeSharedVlog(payload: SharedVlogPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSharedVlog(token: string): SharedVlogPayload | null {
  try {
    const padLen = (4 - (token.length % 4)) % 4;
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<SharedVlogPayload>;
    if (!parsed || typeof parsed.t !== "string") return null;
    return {
      t: parsed.t,
      c: typeof parsed.c === "string" ? parsed.c : "Devlog",
      d: typeof parsed.d === "string" ? parsed.d : "",
      du: typeof parsed.du === "string" ? parsed.du : "VIDEO",
      s: typeof parsed.s === "string" ? parsed.s : "",
      u: typeof parsed.u === "string" ? parsed.u : undefined,
    };
  } catch {
    return null;
  }
}

export function uploadVideoToCloud(
  fileOrBlob: Blob,
  cfg: CloudConfig,
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cfg.cloudName.trim()
    )}/video/upload`;

    const formData = new FormData();
    formData.append("file", fileOrBlob);
    formData.append("upload_preset", cfg.uploadPreset.trim());

    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { secure_url?: string };
          if (data.secure_url) {
            resolve(data.secure_url);
            return;
          }
          reject(new Error("Upload succeeded but no video URL returned."));
        } catch {
          reject(new Error("Invalid response from video upload service."));
        }
      } else {
        reject(new Error(`Upload failed (${xhr.status}). Check Cloud Name & Unsigned Preset.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading video."));
    };

    xhr.send(formData);
  });
}
