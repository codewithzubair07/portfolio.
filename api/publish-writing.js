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

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  // GET /api/publish-writing -> returns non-sensitive integration status
  if (req.method === "GET") {
    return res.status(200).json({
      githubConfigured: Boolean((process.env.GITHUB_TOKEN || "").trim()),
      linkedinConfigured: Boolean((process.env.LINKEDIN_ACCESS_TOKEN || "").trim()),
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: "Unauthorized owner password." });
  }

  try {
    const body = await parseBody(req);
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

    if (!title || !text) {
      return res.status(400).json({ error: "Post title and text are required." });
    }

    const githubToken = (process.env.GITHUB_TOKEN || "").trim();
    if (!githubToken) {
      return res.status(503).json({
        error: "GITHUB_TOKEN is not configured in Vercel Environment Variables yet.",
      });
    }

    // 1. Optional direct publish to LinkedIn if LINKEDIN_ACCESS_TOKEN is configured
    let linkedinResult = {
      posted: false,
      postUrl: customUrl,
      shareIntentUrl: buildLinkedInShareIntentUrl(title, text),
    };
    if (autoPostLinkedIn) {
      linkedinResult = await postToLinkedInProfile({ title, text, url: customUrl });
    }

    // 2. Dispatch GitHub Action (sync-linkedin.yml) to commit public/data/writings.json -> Vercel redeploy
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
        id: `pending-${Date.now()}`,
        number: "NEW",
        title,
        highlight: "",
        category,
        date: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
        readTime: `${Math.max(1, Math.ceil(words / 180))} min read`,
        excerpt: text,
        linkedinUrl: linkedinResult.postUrl || customUrl,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Failed publishing writing",
    });
  }
}
