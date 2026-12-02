import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const WRITINGS_PATH = path.resolve("public", "data", "writings.json");
const DEFAULT_LINKEDIN = "https://www.linkedin.com/in/juber-quraishi-362215319";

function readPayload() {
  const rawClient = process.env.CLIENT_PAYLOAD_JSON;
  if (rawClient && rawClient.trim() && rawClient.trim() !== "null") {
    try {
      const parsed = JSON.parse(rawClient);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch {
      // Fallback to manual inputs below
    }
  }
  return {
    title: process.env.MANUAL_TITLE || "",
    text: process.env.MANUAL_TEXT || "",
    url: process.env.MANUAL_URL || "",
    category: process.env.MANUAL_CATEGORY || "LinkedIn Post",
  };
}

const payload = readPayload();
const rawText = String(payload.excerpt || payload.content || payload.text || "").trim();
const rawTitle =
  String(payload.title || "").trim() ||
  rawText.split(/[\n.!?]/)[0]?.slice(0, 72) ||
  "";

if (!rawTitle && !rawText) {
  console.error("Missing title and post text in payload.");
  process.exit(1);
}

let existing = [];
if (fs.existsSync(WRITINGS_PATH)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(WRITINGS_PATH, "utf-8"));
    if (Array.isArray(parsed)) existing = parsed;
  } catch {
    existing = [];
  }
}

const linkedinUrl = String(payload.linkedinUrl || payload.url || "").trim() || DEFAULT_LINKEDIN;
const excerpt = rawText || rawTitle;
const title = rawTitle || "LinkedIn Post";
const category = String(payload.category || "").trim() || "LinkedIn Post";
const highlight = String(payload.highlight || "").trim();
const images = Array.isArray(payload.images)
  ? payload.images.filter((v) => typeof v === "string" && v.trim()).slice(0, 4)
  : typeof payload.imageUrl === "string" && payload.imageUrl.trim()
  ? [payload.imageUrl.trim()]
  : typeof payload.image === "string" && payload.image.trim()
  ? [payload.image.trim()]
  : [];

const isDuplicate = existing.some(
  (item) =>
    (linkedinUrl !== DEFAULT_LINKEDIN && item.linkedinUrl === linkedinUrl) ||
    (item.title === title && item.excerpt === excerpt)
);

if (isDuplicate) {
  console.log("Post already exists in public/data/writings.json; skipping duplicate.");
  process.exit(0);
}

const words = excerpt.split(/\s+/).filter(Boolean).length;
const readTime =
  String(payload.readTime || "").trim() ||
  `${Math.max(1, Math.ceil(words / 180))} min read`;
const date =
  String(payload.date || "").trim() ||
  new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });

const newEntry = {
  id: `li-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
  number: "01",
  title,
  highlight,
  category,
  date,
  readTime,
  excerpt,
  linkedinUrl,
  ...(images.length > 0 ? { images } : {}),
};

const nextList = [newEntry, ...existing].slice(0, 3).map((item, idx) => ({
  ...item,
  number: String(idx + 1).padStart(2, "0"),
}));

fs.mkdirSync(path.dirname(WRITINGS_PATH), { recursive: true });
fs.writeFileSync(WRITINGS_PATH, JSON.stringify(nextList, null, 2) + "\n");
console.log(`Added LinkedIn entry ${newEntry.number}: ${title}`);
