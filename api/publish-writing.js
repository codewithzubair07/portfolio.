import crypto from "node:crypto";
import { postToLinkedInProfile, buildLinkedInShareIntentUrl } from "./_lib/linkedin.js";

const OWNER_PIN_HASH = (
  process.env.OWNER_PIN_HASH ||
  "d54b9bf4320c16608bb8f931b89d6e1e7146b5d8debac36c8123c2f395e980db"
).toLowerCase();

const GITHUB_REPO = process.env.GITHUB_REPO || "codewithzubair07/portfolio.";
const DEFAULT_LINKEDIN_PROFILE = "https://www.linkedin.com/in/juber-quraishi-362215319";

function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function isAuthorized(req) {
  const pass = req.headers["x-owner-password"];
  if (typeof pass !== "string" || !pass.trim()) return false;
  return sha256(pass.trim()) === OWNER_PIN_HASH;
}

async function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    return req.body ? JSON.parse(req.body) : {};
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf-8");
  return raw ? JSON.parse(raw) : {};
}

async function commitImageToGitHub(githubToken, dataUrl, fileName) {
  const m = /^data:image\/(jpeg|jpg|png|webp|gif);base64,(.+)$/i.exec(dataUrl);
  if (!m) return null;
  const ext = m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase();
  const safeFileName = `${fileName}.${ext}`;
  const repoPath = `public/images/posts/${safeFileName}`;

  const res = await fetch(
    `https://api.github.com/repos/${GITHUB_REPO}/contents/${repoPath}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "juberquraishi-portfolio",
      },
      body: JSON.stringify({
        message: `chore(writing): upload post image ${safeFileName}`,
        content: m[2],
      }),
    }
  );

  if (!res.ok) {
    const errMsg = await res.text().catch(() => "");
    throw new Error(`Failed uploading image to GitHub (${res.status}): ${errMsg || res.statusText}`);
  }

  return `/images/posts/${safeFileName}`;
}

async function fetchWritingsFromGitHub(githubToken) {
  const fileUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/public/data/writings.json`;
  const getRes = await fetch(fileUrl, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "juberquraishi-portfolio",
    },
  });
  if (!getRes.ok) {
    const errMsg = await getRes.text().catch(() => "");
    throw new Error(`Could not read writings.json from GitHub (${getRes.status}): ${errMsg || getRes.statusText}`);
  }
  const fileData = await getRes.json();
  const decoded = Buffer.from(String(fileData.content || "").replace(/\n/g, ""), "base64").toString("utf-8");
  const parsed = JSON.parse(decoded);
  return {
    sha: fileData.sha,
    writings: Array.isArray(parsed) ? parsed : [],
  };
}

async function persistImagesToGitHub(githubToken, rawImages, batchStamp = Date.now()) {
  const persistedImages = [];
  for (let i = 0; i < rawImages.length; i++) {
    const img = typeof rawImages[i] === "string" ? rawImages[i].trim() : "";
    if (!img) continue;
    if (img.startsWith("data:image/")) {
      const committedPath = await commitImageToGitHub(
        githubToken,
        img,
        `post-${batchStamp}-${i + 1}`
      );
      if (committedPath) persistedImages.push(committedPath);
    } else if (/^(https?:\/\/|\/)/i.test(img)) {
      persistedImages.push(img);
    }
  }
  return persistedImages;
}

async function saveWritingsToGitHub(githubToken, nextList, sha, commitMessage) {
  const fileUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/public/data/writings.json`;
  const putRes = await fetch(fileUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "juberquraishi-portfolio",
    },
    body: JSON.stringify({
      message: commitMessage,
      content: Buffer.from(JSON.stringify(nextList, null, 2) + "\n", "utf-8").toString("base64"),
      sha,
    }),
  });

  if (!putRes.ok) {
    const errMsg = await putRes.text().catch(() => "");
    throw new Error(`Could not update writings.json on GitHub (${putRes.status}): ${errMsg || putRes.statusText}`);
  }
}

async function updateWritingInGitHub(
  githubToken,
  { id, originalTitle, title, category, excerpt, linkedinUrl, images }
) {
  const { sha, writings: currentList } = await fetchWritingsFromGitHub(githubToken);
  const idx = currentList.findIndex(
    (item) =>
      (id && item.id === id) ||
      (originalTitle && item.title === originalTitle)
  );

  if (idx === -1) {
    throw new Error("Could not find that post in writings.json yet (if just published, wait ~20s and refresh).");
  }

  const persistedImages = await persistImagesToGitHub(githubToken, images);
  const existing = currentList[idx];
  const words = excerpt.split(/\s+/).filter(Boolean).length;
  const updatedEntry = {
    ...existing,
    title,
    category: category || existing.category || "LinkedIn Post",
    excerpt,
    readTime: `${Math.max(1, Math.ceil(words / 180))} min read`,
    linkedinUrl: linkedinUrl || DEFAULT_LINKEDIN_PROFILE,
  };

  if (persistedImages.length > 0) {
    updatedEntry.images = persistedImages;
  } else {
    delete updatedEntry.images;
    delete updatedEntry.imageUrl;
  }

  const nextList = currentList.map((item, i) => (i === idx ? updatedEntry : item));
  await saveWritingsToGitHub(githubToken, nextList, sha, `chore(writing): update post ${title}`);
  return { updated: true, writing: updatedEntry, writings: nextList };
}

async function deleteWritingFromGitHub(githubToken, { id, title, linkedinUrl }) {
  const { sha, writings: currentList } = await fetchWritingsFromGitHub(githubToken);

  const filtered = currentList.filter((item) => {
    if (id && item.id === id) return false;
    if (title && item.title === title) {
      if (!linkedinUrl || item.linkedinUrl === linkedinUrl) return false;
    }
    return true;
  });

  if (filtered.length === currentList.length) {
    return { deleted: false, writings: currentList };
  }

  const nextList = filtered.slice(0, 3).map((item, idx) => ({
    ...item,
    number: String(idx + 1).padStart(2, "0"),
  }));

  await saveWritingsToGitHub(githubToken, nextList, sha, `chore(writing): delete post ${title || id}`);
  return { deleted: true, writings: nextList };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const reqUrl = new URL(req.url || "/", "http://localhost");
  const githubToken = (process.env.GITHUB_TOKEN || "").trim();

  // GET /api/publish-writing?writings=1 -> reads live writings.json directly from GitHub
  // GET /api/publish-writing -> returns non-sensitive integration status
  if (req.method === "GET") {
    if (reqUrl.searchParams.get("writings") === "1") {
      if (!githubToken) {
        return res.status(503).json({ error: "GITHUB_TOKEN not configured" });
      }
      try {
        const { writings } = await fetchWritingsFromGitHub(githubToken);
        return res.status(200).json({ writings: writings.slice(0, 3) });
      } catch (err) {
        return res.status(500).json({
          error: err instanceof Error ? err.message : "Failed loading writings",
        });
      }
    }
    return res.status(200).json({
      githubConfigured: Boolean(githubToken),
      linkedinConfigured: Boolean((process.env.LINKEDIN_ACCESS_TOKEN || "").trim()),
    });
  }

  if (req.method !== "POST" && req.method !== "DELETE" && req.method !== "PATCH" && req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: "Unauthorized owner password." });
  }

  try {
    const body = await parseBody(req).catch(() => ({}));

    if (req.method === "DELETE") {
      const targetId =
        (reqUrl.searchParams.get("id") || "").trim() ||
        (typeof body.id === "string" ? body.id.trim() : "");
      const targetTitle =
        (reqUrl.searchParams.get("title") || "").trim() ||
        (typeof body.title === "string" ? body.title.trim() : "");
      const targetUrl =
        (reqUrl.searchParams.get("linkedinUrl") || "").trim() ||
        (typeof body.linkedinUrl === "string" ? body.linkedinUrl.trim() : "");

      if (!targetId && !targetTitle) {
        return res.status(400).json({ error: "Post id or title is required to delete." });
      }

      if (!githubToken) {
        return res.status(503).json({
          error: "GITHUB_TOKEN is not configured in Vercel Environment Variables yet.",
        });
      }

      const result = await deleteWritingFromGitHub(githubToken, {
        id: targetId,
        title: targetTitle,
        linkedinUrl: targetUrl,
      });

      return res.status(200).json({
        ok: true,
        deleted: result.deleted,
        writings: result.writings,
      });
    }

    if (req.method === "PATCH" || req.method === "PUT") {
      const id = typeof body.id === "string" ? body.id.trim() : "";
      const originalTitle = typeof body.originalTitle === "string" ? body.originalTitle.trim() : "";
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const excerpt =
        typeof body.excerpt === "string"
          ? body.excerpt.trim()
          : typeof body.text === "string"
          ? body.text.trim()
          : "";
      const category =
        typeof body.category === "string" && body.category.trim()
          ? body.category.trim()
          : "LinkedIn Post";
      const linkedinUrl =
        typeof body.linkedinUrl === "string" && body.linkedinUrl.trim()
          ? body.linkedinUrl.trim()
          : DEFAULT_LINKEDIN_PROFILE;
      const images = Array.isArray(body.images)
        ? body.images.filter((v) => typeof v === "string" && v.trim()).slice(0, 4)
        : [];

      if (!id && !originalTitle) {
        return res.status(400).json({ error: "Target post id is required." });
      }
      if (!title || !excerpt) {
        return res.status(400).json({ error: "Post title and text are required." });
      }
      if (!githubToken) {
        return res.status(503).json({
          error: "GITHUB_TOKEN is not configured in Vercel Environment Variables yet.",
        });
      }

      const result = await updateWritingInGitHub(githubToken, {
        id,
        originalTitle,
        title,
        category,
        excerpt,
        linkedinUrl,
        images,
      });

      return res.status(200).json({
        ok: true,
        updated: result.updated,
        writing: result.writing,
        writings: result.writings,
      });
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const text = typeof body.excerpt === "string"
      ? body.excerpt.trim()
      : typeof body.text === "string"
      ? body.text.trim()
      : "";
    const category =
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim()
        : "LinkedIn Post";
    const customUrl =
      typeof body.linkedinUrl === "string" && body.linkedinUrl.trim()
        ? body.linkedinUrl.trim()
        : DEFAULT_LINKEDIN_PROFILE;
    const autoPostLinkedIn = body.autoPostLinkedIn !== false;
    const rawImages = Array.isArray(body.images)
      ? body.images.filter((v) => typeof v === "string" && v.trim()).slice(0, 4)
      : [];

    if (!title || !text) {
      return res.status(400).json({ error: "Post title and text are required." });
    }

    if (!githubToken) {
      return res.status(503).json({
        error: "GITHUB_TOKEN is not configured in Vercel Environment Variables yet.",
      });
    }

    // 1. Optional direct publish to LinkedIn (with attached images if LINKEDIN_ACCESS_TOKEN is set)
    let linkedinResult = {
      posted: false,
      postUrl: customUrl,
      shareIntentUrl: buildLinkedInShareIntentUrl(title, text),
    };
    if (autoPostLinkedIn) {
      linkedinResult = await postToLinkedInProfile({
        title,
        text,
        url: customUrl,
        images: rawImages,
      });
    }

    // 2. Commit uploaded images into public/images/posts/ so client_payload stays lightweight
    const batchStamp = Date.now();
    const persistedImages = await persistImagesToGitHub(githubToken, rawImages, batchStamp);

    // 3. Dispatch GitHub Action (sync-linkedin.yml) to update public/data/writings.json -> Vercel redeploy
    const dispatchRes = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${githubToken}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "User-Agent": "juberquraishi-portfolio",
        },
        body: JSON.stringify({
          event_type: "linkedin-post",
          client_payload: {
            title,
            text,
            url: linkedinResult.postUrl || customUrl,
            category,
            images: persistedImages,
          },
        }),
      }
    );

    if (!dispatchRes.ok) {
      const errMsg = await dispatchRes.text().catch(() => "");
      return res.status(502).json({
        error: `GitHub dispatch failed (${dispatchRes.status}): ${errMsg || dispatchRes.statusText}`,
      });
    }

    const words = text.split(/\s+/).filter(Boolean).length;
    return res.status(201).json({
      ok: true,
      postedToLinkedIn: Boolean(linkedinResult.posted),
      linkedinPostUrl: linkedinResult.postUrl || customUrl,
      shareIntentUrl: linkedinResult.shareIntentUrl,
      writing: {
        id: `pending-${batchStamp}`,
        number: "01",
        title,
        highlight: "",
        category,
        date: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
        readTime: `${Math.max(1, Math.ceil(words / 180))} min read`,
        excerpt: text,
        linkedinUrl: linkedinResult.postUrl || customUrl,
        images: rawImages.length > 0 ? rawImages : persistedImages,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Failed publishing writing",
    });
  }
}
