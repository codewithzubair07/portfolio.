import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { postToLinkedInProfile, buildLinkedInShareIntentUrl } from "../api/_lib/linkedin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(__dirname, "data");
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, "public", "data");
const UPLOAD_DIR = path.join(ROOT_DIR, "public", "media", "vlogs");
const POST_IMG_DIR = path.join(ROOT_DIR, "public", "images", "posts");
const DIST_DIR = path.join(ROOT_DIR, "dist");

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(POST_IMG_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3001);
const OWNER_PIN_HASH = (
  process.env.OWNER_PIN_HASH ||
  "d54b9bf4320c16608bb8f931b89d6e1e7146b5d8debac36c8123c2f395e980db"
).toLowerCase();
const WEBHOOK_SECRET = process.env.LINKEDIN_WEBHOOK_SECRET || "";
const MAX_UPLOAD_BYTES = 250 * 1024 * 1024; // 250 MB

const db = new DatabaseSync(path.join(DATA_DIR, "portfolio.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS vlogs (
    id TEXT PRIMARY KEY,
    episode TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    duration TEXT NOT NULL,
    script TEXT NOT NULL,
    kind TEXT NOT NULL,
    video_url TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS writings (
    id TEXT PRIMARY KEY,
    number TEXT NOT NULL,
    title TEXT NOT NULL,
    highlight TEXT NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    read_time TEXT NOT NULL,
    excerpt TEXT NOT NULL,
    linkedin_url TEXT,
    images_json TEXT,
    created_at INTEGER NOT NULL
  );
`);

try {
  db.exec("ALTER TABLE writings ADD COLUMN images_json TEXT");
} catch {
  // Column already exists
}

function mapVlogRow(row) {
  return {
    id: row.id,
    episode: row.episode,
    title: row.title,
    category: row.category,
    date: row.date,
    duration: row.duration,
    script: row.script,
    kind: row.kind,
    externalVideoUrl: row.video_url || undefined,
  };
}

function mapWritingRow(row) {
  let images;
  if (typeof row.images_json === "string" && row.images_json.trim()) {
    try {
      const parsed = JSON.parse(row.images_json);
      if (Array.isArray(parsed) && parsed.length > 0) {
        images = parsed;
      }
    } catch {
      // Ignore malformed json
    }
  }
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    highlight: row.highlight,
    category: row.category,
    date: row.date,
    readTime: row.read_time,
    excerpt: row.excerpt,
    linkedinUrl: row.linkedin_url || undefined,
    ...(images ? { images } : {}),
  };
}

function saveLocalPostImages(rawImages) {
  if (!Array.isArray(rawImages)) return [];
  const saved = [];
  const stamp = Date.now();
  for (let i = 0; i < Math.min(4, rawImages.length); i++) {
    const img = typeof rawImages[i] === "string" ? rawImages[i].trim() : "";
    if (!img) continue;
    const match = /^data:image\/(jpeg|jpg|png|webp|gif);base64,(.+)$/i.exec(img);
    if (match) {
      const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
      const fileName = `post-${stamp}-${i + 1}.${ext}`;
      fs.writeFileSync(path.join(POST_IMG_DIR, fileName), Buffer.from(match[2], "base64"));
      saved.push(`/images/posts/${fileName}`);
    } else if (/^(https?:\/\/|\/)/i.test(img)) {
      saved.push(img);
    }
  }
  return saved;
}

// Keep static public/data/*.json synced so git push updates Vercel automatically
function syncPublicJson() {
  const vlogs = db.prepare("SELECT * FROM vlogs ORDER BY created_at DESC").all().map(mapVlogRow);
  const writings = db
    .prepare("SELECT * FROM writings ORDER BY created_at DESC LIMIT 3")
    .all()
    .map((row, idx) => ({
      ...mapWritingRow(row),
      number: String(idx + 1).padStart(2, "0"),
    }));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, "vlogs.json"), JSON.stringify(vlogs, null, 2) + "\n");
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, "writings.json"), JSON.stringify(writings, null, 2) + "\n");
}

// Hydrate SQLite from public/data/*.json if SQLite starts empty
const vlogCount = db.prepare("SELECT COUNT(*) as cnt FROM vlogs").get();
const publicVlogsPath = path.join(PUBLIC_DATA_DIR, "vlogs.json");
if (vlogCount && vlogCount.cnt === 0 && fs.existsSync(publicVlogsPath)) {
  try {
    const items = JSON.parse(fs.readFileSync(publicVlogsPath, "utf-8"));
    if (Array.isArray(items)) {
      const insertVlog = db.prepare(`
        INSERT OR IGNORE INTO vlogs (id, episode, title, category, date, duration, script, kind, video_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const now = Date.now();
      items.forEach((item, idx) => {
        insertVlog.run(
          item.id,
          item.episode,
          item.title,
          item.category || "Devlog",
          item.date || "",
          item.duration || "",
          item.script || "",
          item.kind || "written",
          item.externalVideoUrl || null,
          now - idx * 1000
        );
      });
    }
  } catch {
    // Ignore invalid JSON seed
  }
}

const writingCount = db.prepare("SELECT COUNT(*) as cnt FROM writings").get();
const publicWritingsPath = path.join(PUBLIC_DATA_DIR, "writings.json");
if (writingCount && writingCount.cnt === 0 && fs.existsSync(publicWritingsPath)) {
  try {
    const items = JSON.parse(fs.readFileSync(publicWritingsPath, "utf-8"));
    if (Array.isArray(items)) {
      const insertWriting = db.prepare(`
        INSERT OR IGNORE INTO writings (id, number, title, highlight, category, date, read_time, excerpt, linkedin_url, images_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const now = Date.now();
      items.forEach((item, idx) => {
        const imgs = Array.isArray(item.images) ? item.images : item.imageUrl ? [item.imageUrl] : [];
        insertWriting.run(
          item.id,
          item.number || "01",
          item.title,
          item.highlight || "",
          item.category || "LinkedIn",
          item.date || "",
          item.readTime || "2 min read",
          item.excerpt || "",
          item.linkedinUrl || null,
          imgs.length > 0 ? JSON.stringify(imgs) : null,
          now - idx * 1000
        );
      });
    }
  } catch {
    // Ignore invalid JSON seed
  }
}

syncPublicJson();

function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function isOwnerAuthorized(req) {
  const pass = req.headers["x-owner-password"];
  if (typeof pass !== "string" || !pass.trim()) return false;
  return sha256(pass.trim()) === OWNER_PIN_HASH;
}

function isWebhookAuthorized(req) {
  if (isOwnerAuthorized(req)) return true;
  const secretHeader = req.headers["x-webhook-secret"];
  if (typeof secretHeader !== "string" || !secretHeader.trim()) return false;
  if (WEBHOOK_SECRET) {
    return secretHeader.trim() === WEBHOOK_SECRET;
  }
  return sha256(secretHeader.trim()) === OWNER_PIN_HASH;
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf-8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

const MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".ogg": "video/ogg",
};

function serveVideoWithRanges(req, res, filePath) {
  if (!fs.existsSync(filePath)) {
    sendJson(res, 404, { error: "Video file not found" });
    return;
  }
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_MAP[ext] || "video/webm";
  const range = req.headers.range;

  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!match) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      res.end();
      return;
    }
    const start = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
    if (start >= stat.size || start > end) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      res.end();
      return;
    }
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": contentType,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      "Accept-Ranges": "bytes",
      "Content-Length": stat.size,
      "Content-Type": contentType,
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = reqUrl.pathname;

  try {
    if (pathname === "/api/health" && req.method === "GET") {
      sendJson(res, 200, { ok: true, database: "sqlite" });
      return;
    }

    if (pathname === "/api/auth/verify" && req.method === "POST") {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { ok: false, error: "Incorrect owner password." });
        return;
      }
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname === "/api/vlogs" && req.method === "GET") {
      const rows = db.prepare("SELECT * FROM vlogs ORDER BY created_at DESC").all();
      sendJson(res, 200, { vlogs: rows.map(mapVlogRow) });
      return;
    }

    if (pathname.startsWith("/api/vlogs/") && pathname !== "/api/vlogs/upload" && req.method === "GET") {
      const id = decodeURIComponent(pathname.slice("/api/vlogs/".length));
      const row = db.prepare("SELECT * FROM vlogs WHERE id = ?").get(id);
      if (!row) {
        sendJson(res, 404, { error: "Vlog not found" });
        return;
      }
      sendJson(res, 200, { vlog: mapVlogRow(row) });
      return;
    }

    // Upload video directly to public/media/vlogs so it works locally AND deploys to Vercel on git push
    if (pathname === "/api/vlogs/upload" && req.method === "POST") {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { error: "Owner authentication required." });
        return;
      }

      const rawExt = (reqUrl.searchParams.get("ext") || "webm").toLowerCase().replace(/[^a-z0-9]/g, "");
      const allowedExt = ["webm", "mp4", "mov", "ogg"].includes(rawExt) ? rawExt : "webm";
      const fileName = `vlog-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${allowedExt}`;
      const destPath = path.join(UPLOAD_DIR, fileName);

      let total = 0;
      let aborted = false;
      const writeStream = fs.createWriteStream(destPath);

      req.on("data", (chunk) => {
        total += chunk.length;
        if (total > MAX_UPLOAD_BYTES && !aborted) {
          aborted = true;
          writeStream.destroy();
          fs.rm(destPath, { force: true }, () => {});
          sendJson(res, 413, { error: "Video exceeds 250MB limit." });
          req.destroy();
        }
      });

      req.pipe(writeStream);

      writeStream.on("finish", () => {
        if (!aborted) {
          sendJson(res, 201, { videoUrl: `/media/vlogs/${fileName}` });
        }
      });

      writeStream.on("error", () => {
        if (!aborted) {
          fs.rm(destPath, { force: true }, () => {});
          sendJson(res, 500, { error: "Failed saving video file." });
        }
      });
      return;
    }

    if (pathname === "/api/vlogs" && req.method === "POST") {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { error: "Owner authentication required." });
        return;
      }
      const body = await readJsonBody(req);
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const script = typeof body.script === "string" ? body.script.trim() : "";
      const videoUrl =
        typeof body.externalVideoUrl === "string" && body.externalVideoUrl.trim()
          ? body.externalVideoUrl.trim()
          : null;

      if (!title || (!script && !videoUrl)) {
        sendJson(res, 400, { error: "Title and script or video are required." });
        return;
      }

      const cntRow = db.prepare("SELECT COUNT(*) as cnt FROM vlogs").get();
      const nextNum = (cntRow?.cnt || 0) + 1;
      const id = `vlog-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
      const episode = `EP.${String(nextNum).padStart(2, "0")}`;
      const category = typeof body.category === "string" && body.category.trim() ? body.category.trim() : "Devlog";
      const date =
        typeof body.date === "string" && body.date.trim()
          ? body.date.trim()
          : new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
      const duration =
        typeof body.duration === "string" && body.duration.trim() ? body.duration.trim() : videoUrl ? "VIDEO" : "2 min read";
      const kind = videoUrl ? "video" : "written";

      db.prepare(`
        INSERT INTO vlogs (id, episode, title, category, date, duration, script, kind, video_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, episode, title, category, date, duration, script || "Recorded video vlog.", kind, videoUrl, Date.now());

      syncPublicJson();
      const created = db.prepare("SELECT * FROM vlogs WHERE id = ?").get(id);
      sendJson(res, 201, { vlog: mapVlogRow(created) });
      return;
    }

    if (pathname.startsWith("/api/vlogs/") && req.method === "DELETE") {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { error: "Owner authentication required." });
        return;
      }
      const id = decodeURIComponent(pathname.slice("/api/vlogs/".length));
      const existing = db.prepare("SELECT * FROM vlogs WHERE id = ?").get(id);
      if (!existing) {
        sendJson(res, 404, { error: "Vlog not found" });
        return;
      }
      db.prepare("DELETE FROM vlogs WHERE id = ?").run(id);
      if (typeof existing.video_url === "string" && existing.video_url.startsWith("/media/vlogs/")) {
        const safeName = path.basename(existing.video_url);
        fs.rm(path.join(UPLOAD_DIR, safeName), { force: true }, () => {});
      }
      syncPublicJson();
      sendJson(res, 200, { deleted: true });
      return;
    }

    if (pathname.startsWith("/media/vlogs/") && req.method === "GET") {
      const safeName = path.basename(decodeURIComponent(pathname.slice("/media/vlogs/".length)));
      if (!safeName) {
        sendJson(res, 400, { error: "Invalid filename" });
        return;
      }
      serveVideoWithRanges(req, res, path.join(UPLOAD_DIR, safeName));
      return;
    }

    if (pathname === "/api/publish-writing" && req.method === "GET") {
      if (reqUrl.searchParams.get("writings") === "1") {
        const rows = db.prepare("SELECT * FROM writings ORDER BY created_at DESC LIMIT 3").all();
        sendJson(res, 200, { writings: rows.map(mapWritingRow) });
        return;
      }
      sendJson(res, 200, {
        githubConfigured: true,
        linkedinConfigured: Boolean((process.env.LINKEDIN_ACCESS_TOKEN || "").trim()),
      });
      return;
    }

    if (pathname === "/api/publish-writing" && req.method === "POST") {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { error: "Owner authentication required." });
        return;
      }
      const body = await readJsonBody(req, 12 * 1024 * 1024);
      const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
      const rawText =
        typeof body.excerpt === "string"
          ? body.excerpt.trim()
          : typeof body.text === "string"
          ? body.text.trim()
          : "";
      if (!rawTitle || !rawText) {
        sendJson(res, 400, { error: "Post title and text are required." });
        return;
      }
      const category =
        typeof body.category === "string" && body.category.trim()
          ? body.category.trim()
          : "LinkedIn Post";
      const customUrl =
        typeof body.linkedinUrl === "string" && body.linkedinUrl.trim()
          ? body.linkedinUrl.trim()
          : "https://www.linkedin.com/in/juber-quraishi-362215319";
      const autoPostLinkedIn = body.autoPostLinkedIn !== false;
      const rawImages = Array.isArray(body.images)
        ? body.images.filter((v) => typeof v === "string" && v.trim()).slice(0, 4)
        : [];

      let linkedinResult = {
        posted: false,
        postUrl: customUrl,
        shareIntentUrl: buildLinkedInShareIntentUrl(rawTitle, rawText),
      };
      if (autoPostLinkedIn) {
        linkedinResult = await postToLinkedInProfile({
          title: rawTitle,
          text: rawText,
          url: customUrl,
          images: rawImages,
        });
      }

      const savedImages = saveLocalPostImages(rawImages);
      const cntRow = db.prepare("SELECT COUNT(*) as cnt FROM writings").get();
      const nextNum = (cntRow?.cnt || 0) + 1;
      const id = `li-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
      const number = String(nextNum).padStart(2, "0");
      const date = new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
      const words = rawText.split(/\s+/).filter(Boolean).length;
      const readTime = `${Math.max(1, Math.ceil(words / 180))} min read`;

      db.prepare(`
        INSERT INTO writings (id, number, title, highlight, category, date, read_time, excerpt, linkedin_url, images_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        number,
        rawTitle,
        "",
        category,
        date,
        readTime,
        rawText,
        linkedinResult.postUrl || customUrl,
        savedImages.length > 0 ? JSON.stringify(savedImages) : null,
        Date.now()
      );

      syncPublicJson();
      const created = db.prepare("SELECT * FROM writings WHERE id = ?").get(id);
      sendJson(res, 201, {
        ok: true,
        postedToLinkedIn: Boolean(linkedinResult.posted),
        linkedinPostUrl: linkedinResult.postUrl || customUrl,
        shareIntentUrl: linkedinResult.shareIntentUrl,
        writing: mapWritingRow(created),
      });
      return;
    }

    if (pathname === "/api/publish-writing" && (req.method === "PATCH" || req.method === "PUT")) {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { error: "Owner authentication required." });
        return;
      }
      const body = await readJsonBody(req, 12 * 1024 * 1024);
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
          : "https://www.linkedin.com/in/juber-quraishi-362215319";

      if (!title || !excerpt) {
        sendJson(res, 400, { error: "Post title and text are required." });
        return;
      }

      let existing = id ? db.prepare("SELECT * FROM writings WHERE id = ?").get(id) : null;
      if (!existing && originalTitle) {
        existing = db.prepare("SELECT * FROM writings WHERE title = ?").get(originalTitle);
      }
      if (!existing) {
        sendJson(res, 404, { error: "Post not found." });
        return;
      }

      const rawImages = Array.isArray(body.images)
        ? body.images.filter((v) => typeof v === "string" && v.trim()).slice(0, 4)
        : [];
      const savedImages = saveLocalPostImages(rawImages);
      const words = excerpt.split(/\s+/).filter(Boolean).length;
      const readTime = `${Math.max(1, Math.ceil(words / 180))} min read`;

      db.prepare(`
        UPDATE writings
        SET title = ?, category = ?, read_time = ?, excerpt = ?, linkedin_url = ?, images_json = ?
        WHERE id = ?
      `).run(
        title,
        category,
        readTime,
        excerpt,
        linkedinUrl,
        savedImages.length > 0 ? JSON.stringify(savedImages) : null,
        existing.id
      );

      syncPublicJson();
      const updated = db.prepare("SELECT * FROM writings WHERE id = ?").get(existing.id);
      const remaining = db
        .prepare("SELECT * FROM writings ORDER BY created_at DESC LIMIT 3")
        .all()
        .map((row, idx) => ({
          ...mapWritingRow(row),
          number: String(idx + 1).padStart(2, "0"),
        }));
      sendJson(res, 200, {
        ok: true,
        updated: true,
        writing: mapWritingRow(updated),
        writings: remaining,
      });
      return;
    }

    if (pathname === "/api/writings" && req.method === "GET") {
      const rows = db.prepare("SELECT * FROM writings ORDER BY created_at DESC LIMIT 3").all();
      sendJson(res, 200, { writings: rows.map(mapWritingRow) });
      return;
    }

    if ((pathname === "/api/writings" || pathname === "/api/linkedin/webhook") && req.method === "POST") {
      if (!isWebhookAuthorized(req)) {
        sendJson(res, 401, { error: "Unauthorized. Valid owner password or webhook secret required." });
        return;
      }
      const body = await readJsonBody(req, 12 * 1024 * 1024);
      const rawText =
        typeof body.excerpt === "string"
          ? body.excerpt.trim()
          : typeof body.content === "string"
          ? body.content.trim()
          : typeof body.text === "string"
          ? body.text.trim()
          : "";
      const rawTitle =
        typeof body.title === "string" && body.title.trim()
          ? body.title.trim()
          : rawText.split(/[\n.!?]/)[0]?.slice(0, 72) || "LinkedIn Post";

      if (!rawTitle && !rawText) {
        sendJson(res, 400, { error: "Title or post content is required." });
        return;
      }

      const rawImages = Array.isArray(body.images)
        ? body.images.filter((v) => typeof v === "string" && v.trim()).slice(0, 4)
        : typeof body.imageUrl === "string" && body.imageUrl.trim()
        ? [body.imageUrl.trim()]
        : [];
      const savedImages = saveLocalPostImages(rawImages);
      const cntRow = db.prepare("SELECT COUNT(*) as cnt FROM writings").get();
      const nextNum = (cntRow?.cnt || 0) + 1;
      const id = `li-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
      const number = String(nextNum).padStart(2, "0");
      const highlight = typeof body.highlight === "string" ? body.highlight.trim() : "";
      const category = typeof body.category === "string" && body.category.trim() ? body.category.trim() : "LinkedIn";
      const date =
        typeof body.date === "string" && body.date.trim()
          ? body.date.trim()
          : new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
      const words = (rawText || rawTitle).split(/\s+/).length;
      const readTime =
        typeof body.readTime === "string" && body.readTime.trim()
          ? body.readTime.trim()
          : `${Math.max(1, Math.ceil(words / 180))} min read`;
      const linkedinUrl =
        typeof body.linkedinUrl === "string" && body.linkedinUrl.trim()
          ? body.linkedinUrl.trim()
          : typeof body.url === "string" && body.url.trim()
          ? body.url.trim()
          : "https://www.linkedin.com/in/juber-quraishi-362215319";

      db.prepare(`
        INSERT INTO writings (id, number, title, highlight, category, date, read_time, excerpt, linkedin_url, images_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        number,
        rawTitle,
        highlight,
        category,
        date,
        readTime,
        rawText || rawTitle,
        linkedinUrl,
        savedImages.length > 0 ? JSON.stringify(savedImages) : null,
        Date.now()
      );

      syncPublicJson();
      const created = db.prepare("SELECT * FROM writings WHERE id = ?").get(id);
      sendJson(res, 201, { writing: mapWritingRow(created) });
      return;
    }

    if (pathname.startsWith("/images/posts/") && req.method === "GET") {
      const safeName = path.basename(decodeURIComponent(pathname.slice("/images/posts/".length)));
      const filePath = path.join(POST_IMG_DIR, safeName);
      if (safeName && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_MAP[ext] || "application/octet-stream" });
        fs.createReadStream(filePath).pipe(res);
        return;
      }
    }

    if (pathname === "/api/publish-writing" && req.method === "DELETE") {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { error: "Owner authentication required." });
        return;
      }
      const body = await readJsonBody(req).catch(() => ({}));
      const targetId =
        (reqUrl.searchParams.get("id") || "").trim() ||
        (typeof body.id === "string" ? body.id.trim() : "");
      const targetTitle =
        (reqUrl.searchParams.get("title") || "").trim() ||
        (typeof body.title === "string" ? body.title.trim() : "");
      if (!targetId && !targetTitle) {
        sendJson(res, 400, { error: "Post id or title is required." });
        return;
      }
      if (targetId) {
        db.prepare("DELETE FROM writings WHERE id = ?").run(targetId);
      }
      if (targetTitle) {
        db.prepare("DELETE FROM writings WHERE title = ?").run(targetTitle);
      }
      syncPublicJson();
      const remaining = db
        .prepare("SELECT * FROM writings ORDER BY created_at DESC LIMIT 3")
        .all()
        .map((row, idx) => ({
          ...mapWritingRow(row),
          number: String(idx + 1).padStart(2, "0"),
        }));
      sendJson(res, 200, { ok: true, deleted: true, writings: remaining });
      return;
    }

    if (pathname.startsWith("/api/writings/") && req.method === "DELETE") {
      if (!isOwnerAuthorized(req)) {
        sendJson(res, 401, { error: "Owner authentication required." });
        return;
      }
      const id = decodeURIComponent(pathname.slice("/api/writings/".length));
      db.prepare("DELETE FROM writings WHERE id = ?").run(id);
      syncPublicJson();
      sendJson(res, 200, { ok: true, deleted: true });
      return;
    }

    if (fs.existsSync(DIST_DIR) && req.method === "GET") {
      const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const resolved = path.join(DIST_DIR, requested);
      if (resolved.startsWith(DIST_DIR) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        const ext = path.extname(resolved).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_MAP[ext] || "application/octet-stream" });
        fs.createReadStream(resolved).pipe(res);
        return;
      }
      const indexPath = path.join(DIST_DIR, "index.html");
      if (fs.existsSync(indexPath)) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        fs.createReadStream(indexPath).pipe(res);
        return;
      }
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : "Server error" });
  }
});

server.listen(PORT, () => {
  console.log(`[portfolio-cloud] API & media server listening on http://localhost:${PORT}`);
});
