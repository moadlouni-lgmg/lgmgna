import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const ALLOWED_DRAFT_KEYS = new Set(["slug", "title", "author", "date", "blog", "image", "body"]);
const GROUPED_LIST_KINDS = new Set(["list", "items", "bullets"]);
const FLAT_LIST_KINDS = new Set(["item", "bullet", "list-item", "listitem", "list_item", "li"]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const IMAGE_EXT_RE = /\.(webp|png|jpe?g|gif|svg)$/i;
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const HTML_ENTITY_RE = /&(?:#\d+|#x[0-9a-fA-F]+|lt|gt|quot|apos|amp);/i;
const MD_LINK_RE = /!?\[[^\]]*\]\([^)]*\)/;
const MD_BOLD_RE = /(\*\*|__)\S(?:[\s\S]*?\S)?\1/;
const MD_HEADING_RE = /^#{1,6}\s/;
const PROTOCOL_RE = /\b(?:javascript|vbscript):|\bdata:\s*text\/html/i;
const FENCE = "\x60\x60\x60";
const MAX_DRAFT_BYTES = 512 * 1024;
const PLACEHOLDER_IMAGES = new Set(["placeholder", "replace-me", "your-image", "your-image-id", "image-id", "todo", "tbd", "changeme", "choose-image", "sample-image", "example-image", "none", "null", "undefined"]);
const KNOWN_ALIASES = ["terms---conditions", "products/rough-terrain-scissor-lifts/3369e"];
const KNOWN_FORMS = ["parts-order", "Sales-Inquiry", "contact", "warranty-registration", "newsletter-signup", "survey", "media-contact", "service-request", "service-center-inquiry-form", "warranty-claim", "career-interest", "brochure-email"];
const KNOWN_LOOKUPS = ["service-bulletins", "manuals-parts-bulletins"];
const RESERVED_ROUTES = ["", "index", "api", "api/brochure", "_next", "images", "documents", "404", "500", "not-found", "search", "search.json", "favicon.ico", "robots.txt", "sitemap.xml", "sitemap"];

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const normalizeRoute = (s) => String(s).trim().replace(/^\/+|\/+$/g, "").toLowerCase();

function readJsonStrict(filePath, label, maxBytes = 0) {
  let raw;
  try { raw = readFileSync(filePath, "utf8"); } catch { throw new Error(`Could not read ${label} at ${filePath}`); }
  if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
  if (maxBytes > 0 && Buffer.byteLength(raw, "utf8") > maxBytes) throw new Error(`${label} exceeds ${maxBytes} byte limit`);
  let hasForbidden = false;
  let parsed;
  try {
    parsed = JSON.parse(raw, (key, value) => {
      if (FORBIDDEN_KEYS.has(key)) hasForbidden = true;
      return value;
    });
  } catch { throw new Error(`Invalid JSON in ${label}`); }
  if (hasForbidden) throw new Error(`Disallowed key name in ${label}`);
  return { raw, parsed };
}

function isValidCalendarDate(year, monthIndex, day) {
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || !Number.isInteger(day)) return false;
  if (year < 1970 || year > 2100 || monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, monthIndex, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === monthIndex && dt.getUTCDate() === day;
}

export function formatDate(year, monthIndex, day) {
  return `${MONTHS[monthIndex]} ${day}, ${year}`;
}

export function parseDate(input) {
  if (typeof input !== "string" || CONTROL_RE.test(input) || /[\r\n]/.test(input)) return null;
  const value = input.trim();
  const longMatch = /^([A-Z][a-z]+) ([1-9]|[12][0-9]|3[01]), (\d{4})$/.exec(value);
  if (longMatch) {
    const monthIndex = MONTHS.indexOf(longMatch[1]);
    const day = Number(longMatch[2]);
    const year = Number(longMatch[3]);
    if (!isValidCalendarDate(year, monthIndex, day)) return null;
    return { year, monthIndex, day, formatted: formatDate(year, monthIndex, day), timestamp: Date.UTC(year, monthIndex, day) };
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const monthIndex = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    if (!isValidCalendarDate(year, monthIndex, day)) return null;
    return { year, monthIndex, day, formatted: formatDate(year, monthIndex, day), timestamp: Date.UTC(year, monthIndex, day) };
  }
  return null;
}

function extractBraced(src, openIdx) {
  if (openIdx < 0 || src[openIdx] !== "{") return "";
  let depth = 0;
  let quote = "";
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === "\\") { i++; continue; }
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "\x60") { quote = ch; continue; }
    if (ch === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (ch === "/" && src[i + 1] === "*") { const end = src.indexOf("*/", i + 2); if (end === -1) return ""; i = end + 1; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) return src.slice(openIdx + 1, i); }
  }
  return "";
}

function collectMapEntries(block, add, source) {
  const clean = block.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const re = /(?:["']([^"']+)["']|\b([A-Za-z0-9_-]+))\s*:\s*["']([^"']+)["']/g;
  for (const m of clean.matchAll(re)) {
    const k = m[1] || m[2];
    if (k && !/\s/.test(k)) add(k, source);
    if (m[3] && !/\s/.test(m[3])) add(m[3], source);
  }
}

function collectNestedResources(node, add) {
  if (Array.isArray(node)) { for (const x of node) collectNestedResources(x, add); return; }
  if (!isPlainObject(node)) return;
  if (typeof node.slug === "string") add(node.slug, "resources.json");
  for (const k of ["path", "href"]) {
    const v = node[k];
    if (typeof v === "string" && /^\/(?!\/)/.test(v) && !v.toLowerCase().endsWith(".pdf")) add(v.split(/[?#]/)[0], "resources.json");
  }
  for (const v of Object.values(node)) { if (v && typeof v === "object") collectNestedResources(v, add); }
}

function walkAppRoutes(dir, segments, add) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    if (entry.isDirectory()) {
      if (entry.name.startsWith("@")) continue;
      const next = /^\(.+\)$/.test(entry.name) ? segments : [...segments, entry.name];
      walkAppRoutes(path.join(dir, entry.name), next, add);
    } else if (entry.isFile() && /^(page|route)\.(t|j)sx?$/.test(entry.name)) {
      if (!segments.some((s) => s.startsWith("["))) add(segments.join("/"), "app route");
    }
  }
}

export function collectRoutes(rootDir, articles) {
  const routes = new Map();
  const add = (raw, source) => {
    if (typeof raw !== "string") return;
    const key = normalizeRoute(raw);
    if (!routes.has(key)) routes.set(key, new Set());
    routes.get(key).add(source);
  };
  const readOpt = (rel, fn) => {
    const full = path.join(rootDir, rel);
    if (existsSync(full)) fn(readJsonStrict(full, rel).parsed);
  };
  for (const r of KNOWN_ALIASES) add(r, "alias");
  for (const r of KNOWN_FORMS) add(r, "form");
  for (const r of KNOWN_LOOKUPS) add(r, "lookup");
  for (const r of RESERVED_ROUTES) add(r, "reserved");
  for (const a of articles) { if (a && typeof a.slug === "string") add(a.slug, "articles.json"); }

  let models = [];
  let families = [];
  readOpt("content/sitemap.json", (d) => { if (Array.isArray(d)) for (const s of d) add(s, "sitemap.json"); });
  readOpt("content/models.json", (d) => { if (Array.isArray(d)) { models = d; for (const m of d) if (m) { add(m.slug, "models.json"); add(m.alias, "model alias"); } } });
  readOpt("content/families.json", (d) => { if (Array.isArray(d)) { families = d; for (const f of d) if (f) add(f.slug, "families.json"); } });
  readOpt("content/pages.json", (d) => {
    if (Array.isArray(d)) { for (const p of d) if (p) { add(p.slug, "pages.json"); add(p.path, "pages.json"); } }
    else if (isPlainObject(d)) {
      for (const [k, v] of Object.entries(d)) {
        add(k, "pages.json");
        if (isPlainObject(v)) { add(v.slug, "pages.json"); add(v.path, "pages.json"); }
      }
    }
  });
  readOpt("content/resources.json", (d) => collectNestedResources(d, add));
  readOpt("content/aliases.json", (d) => {
    if (isPlainObject(d)) { for (const [k, v] of Object.entries(d)) { add(k, "aliases.json"); add(v, "aliases.json"); } }
    else if (Array.isArray(d)) {
      for (const x of d) {
        if (typeof x === "string") add(x, "aliases.json");
        else if (isPlainObject(x)) for (const k of ["from", "to", "alias", "slug", "target"]) add(x[k], "aliases.json");
      }
    }
  });
  readOpt("out/search.json", (d) => { if (Array.isArray(d)) for (const e of d) if (e) add(e.slug, "out/search.json"); });

  const dataTs = path.join(rootDir, "components", "data.ts");
  if (existsSync(dataTs)) {
    const src = readFileSync(dataTs, "utf8");
    for (const m of src.matchAll(/\baliases\b\s*(?::[^=]+)?=\s*\{/g)) {
      collectMapEntries(extractBraced(src, m.index + m[0].length - 1), add, "data.ts alias");
    }
    const fnRe = /\b(?:function\s+resolveSlug\s*\([^)]*\)(?:\s*:[^{]+)?|const\s+resolveSlug\s*=\s*\([^)]*\)(?:\s*:[^=]+)?\s*=>)\s*\{/;
    const fn = fnRe.exec(src);
    if (fn) {
      const block = extractBraced(src, fn.index + fn[0].length - 1);
      collectMapEntries(block, add, "data.ts alias");
      for (const m of block.matchAll(/(?:===?|case)\s*["']([^"']+)["']/g)) add(m[1], "data.ts alias");
    }
  }
  const catchAll = path.join(rootDir, "app", "[...path]", "page.tsx");
  if (existsSync(catchAll)) {
    const src = readFileSync(catchAll, "utf8");
    const gsp = /\bgenerateStaticParams\s*\([^)]*\)\s*\{/.exec(src);
    if (gsp) {
      const block = extractBraced(src, gsp.index + gsp[0].length - 1);
      const setMatch = /new\s+Set\s*\(\s*\[([\s\S]*?)\]\s*\)/.exec(block);
      if (setMatch) {
        for (const m of setMatch[1].matchAll(/["']([^"']+)["']/g)) if (!/\s/.test(m[1])) add(m[1], "generateStaticParams");
      }
    }
  }
  const appDir = path.join(rootDir, "app");
  if (existsSync(appDir) && statSync(appDir).isDirectory()) walkAppRoutes(appDir, [], add);
  const pubDir = path.join(rootDir, "public");
  if (existsSync(pubDir) && statSync(pubDir).isDirectory()) {
    for (const entry of readdirSync(pubDir)) if (!entry.startsWith(".")) add(entry, "public");
  }
  return { routes, models, families };
}

export function detectArticleConventions(articles, rootDir) {
  let listMode = null;
  let listKind = null;
  for (const a of articles) {
    if (!a || !Array.isArray(a.body)) continue;
    for (const b of a.body) {
      if (!b || typeof b !== "object") continue;
      if (GROUPED_LIST_KINDS.has(b.kind) && Array.isArray(b.items)) { listMode = "grouped"; listKind = b.kind; break; }
      if ((FLAT_LIST_KINDS.has(b.kind) || b.kind === "list") && typeof b.text === "string") { listMode = "flat"; listKind = b.kind; break; }
    }
    if (listMode) break;
  }
  if (!listMode && rootDir) {
    const pagesTsx = path.join(rootDir, "components", "Pages.tsx");
    if (existsSync(pagesTsx)) {
      const src = readFileSync(pagesTsx, "utf8");
      const g = /(?:\.kind\s*===?|\bcase)\s*["'](list|items|bullets)["']/.exec(src);
      if (g && /\.items\b/.test(src)) { listMode = "grouped"; listKind = g[1]; }
      else {
        const f = /(?:\.kind\s*===?|\bcase)\s*["'](item|bullet|list-item|li)["']/.exec(src);
        if (f) { listMode = "flat"; listKind = f[1]; }
      }
    }
  }
  if (!listMode) { listMode = "grouped"; listKind = "list"; }
  const hasBlogFalse = articles.some((a) => a && a.blog === false);
  const omitsBlogWhenFalse = !hasBlogFalse && articles.some((a) => a && !Object.hasOwn(a, "blog"));
  const hasOptionalAuthor = articles.some((a) => a && (!Object.hasOwn(a, "author") || a.author === ""));
  const omitsBlankAuthor = hasOptionalAuthor && articles.some((a) => a && !Object.hasOwn(a, "author"));
  return { listMode, listKind, omitsBlogWhenFalse, hasOptionalAuthor, omitsBlankAuthor };
}

function checkPlainText(value, label, maxLen, errors) {
  if (typeof value !== "string") { errors.push(`${label} must be text`); return ""; }
  if (CONTROL_RE.test(value) || /[\r\n]/.test(value)) { errors.push(`${label} must be a single line without control characters`); return ""; }
  const trimmed = value.trim();
  if (!trimmed) { errors.push(`${label} is required`); return ""; }
  if (trimmed.length > maxLen) errors.push(`${label} must be at most ${maxLen} characters`);
  if (/[<>]/.test(trimmed)) errors.push(`${label} must not contain HTML tags or angle brackets`);
  if (HTML_ENTITY_RE.test(trimmed)) errors.push(`${label} must not contain HTML entities`);
  if (MD_LINK_RE.test(trimmed) || trimmed.includes(FENCE) || MD_BOLD_RE.test(trimmed) || MD_HEADING_RE.test(trimmed)) errors.push(`${label} must be plain text without Markdown syntax`);
  if (PROTOCOL_RE.test(trimmed)) errors.push(`${label} contains a disallowed script or data URI`);
  return trimmed;
}

function hasWebpHeader(filePath) {
  const buf = Buffer.alloc(12);
  let fd;
  try {
    fd = openSync(filePath, "r");
    const n = readSync(fd, buf, 0, 12, 0);
    return n === 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function checkOnlyKeys(obj, allowed, label, errors) {
  for (const k of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(k) || !allowed.has(k)) errors.push(`${label} has unsupported field "${k}"`);
  }
}

function checkImage(rawImage, ctx, allowSharedImage, errors, warnings) {
  if (typeof rawImage !== "string" || CONTROL_RE.test(rawImage) || /\s/.test(rawImage) || !rawImage) {
    errors.push("Image identifier must be a non-empty string without spaces");
    return "";
  }
  if (IMAGE_EXT_RE.test(rawImage)) { errors.push("Image identifier must not include a file extension"); return ""; }
  if (/-sm$/i.test(rawImage)) { errors.push("Use the base image identifier without the -sm suffix"); return ""; }
  if (rawImage.length > 100 || !IMAGE_ID_RE.test(rawImage)) { errors.push("Image identifier may contain only letters, numbers, hyphens, and underscores"); return ""; }
  if (PLACEHOLDER_IMAGES.has(rawImage.toLowerCase())) { errors.push("Image identifier looks like a placeholder and must be replaced"); return ""; }

  const imagesDir = path.resolve(ctx.rootDir, "public", "images");
  if (!existsSync(imagesDir) || !statSync(imagesDir).isDirectory()) {
    errors.push(`Missing public/images directory for "${rawImage}"`);
    return "";
  }
  const imagesReal = realpathSync(imagesDir);
  const exactNames = new Set(readdirSync(imagesDir));
  for (const suffix of ["", "-sm"]) {
    const file = `${rawImage}${suffix}.webp`;
    const candidate = path.resolve(imagesDir, file);
    if (!candidate.startsWith(imagesDir + path.sep)) { errors.push(`Invalid image path "${file}"`); continue; }
    if (!existsSync(candidate)) { errors.push(`Missing image file public/images/${file}`); continue; }
    if (!exactNames.has(file)) { errors.push(`Image filename case mismatch for public/images/${file}`); continue; }
    const st = statSync(candidate);
    if (!st.isFile()) { errors.push(`Image path is not a regular file public/images/${file}`); continue; }
    if (!realpathSync(candidate).startsWith(imagesReal + path.sep)) { errors.push(`Image file points outside public/images public/images/${file}`); continue; }
    if (st.size === 0) warnings.push(`Image file public/images/${file} is empty`);
    else if (!hasWebpHeader(candidate)) warnings.push(`Image file public/images/${file} does not start with a standard WebP header`);
  }

  const lower = rawImage.toLowerCase();
  const reused = ctx.articles.filter((a) => a && typeof a.image === "string" && a.image.toLowerCase() === lower).map((a) => a.slug);
  if (reused.length) {
    const list = reused.join(", ");
    if (allowSharedImage) warnings.push(`Image "${rawImage}" is shared with existing article(s) (${list}). Confirm the photo matches this article.`);
    else errors.push(`Image "${rawImage}" is already used by existing article(s) (${list}). Use a unique image or pass --allow-shared-image after confirming the photo matches.`);
  }
  const catalog = [];
  for (const m of ctx.models) if (m && Array.isArray(m.photos) && m.photos.some((p) => typeof p === "string" && p.toLowerCase() === lower)) catalog.push(`model ${m.code || m.name || m.slug}`);
  for (const f of ctx.families) if (f && typeof f.image === "string" && f.image.toLowerCase() === lower) catalog.push(`family ${f.name || f.slug}`);
  if (catalog.length) warnings.push(`Image "${rawImage}" is used by ${catalog.join(", ")}. Confirm the photo matches every model named.`);
  return rawImage;
}

export function validateDraft(draft, ctx, options = {}) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(draft)) return { ok: false, errors: ["Draft must be a JSON object"], warnings, article: null, timestamp: 0 };
  checkOnlyKeys(draft, ALLOWED_DRAFT_KEYS, "Draft", errors);

  let slug = "";
  if (typeof draft.slug !== "string" || CONTROL_RE.test(draft.slug) || /[\r\n]/.test(draft.slug)) {
    errors.push("Slug must be a single-line string");
  } else {
    slug = draft.slug.trim();
    const norm = normalizeRoute(slug);
    const conflict = norm ? ctx.routes.get(norm) : null;
    if (conflict) errors.push(`Slug "${slug}" collides with existing route or alias (${[...conflict].join(", ")})`);
    if (!slug) errors.push("Slug is required");
    else if (draft.slug !== slug || slug.length < 2 || slug.length > 120 || !SLUG_RE.test(slug)) {
      errors.push("Slug must use lowercase letters, numbers, and single hyphens");
    }
  }

  const title = checkPlainText(draft.title, "Title", 200, errors);
  const blog = typeof draft.blog === "boolean" ? draft.blog : (errors.push("Blog field must be true or false"), true);
  let author = "";
  const blankPressAuthor = blog === false && ctx.conventions.hasOptionalAuthor && (draft.author === undefined || (typeof draft.author === "string" && !CONTROL_RE.test(draft.author) && draft.author.trim() === ""));
  if (!blankPressAuthor) author = checkPlainText(draft.author, "Author", 120, errors);

  const parsedDate = parseDate(draft.date);
  if (!parsedDate) errors.push("Date must be a valid calendar date such as November 19, 2026 or 2026-11-19");

  const image = checkImage(draft.image, ctx, Boolean(options.allowSharedImage), errors, warnings);

  const body = [];
  let paragraphCount = 0;
  const textKeys = new Set(["kind", "text"]);
  const listKeys = new Set(["kind", "items"]);
  if (!Array.isArray(draft.body)) {
    errors.push("Body must be an array of blocks");
  } else if (draft.body.length === 0) {
    errors.push("Body must contain at least one block");
  } else if (draft.body.length > 200) {
    errors.push("Body must contain at most 200 blocks");
  } else {
    const conv = ctx.conventions;
    draft.body.forEach((b, i) => {
      const label = `Block ${i + 1}`;
      if (!isPlainObject(b) || typeof b.kind !== "string") { errors.push(`${label} must be an object with a kind`); return; }
      if (b.kind === "heading") {
        checkOnlyKeys(b, textKeys, label, errors);
        const text = checkPlainText(b.text, `${label} heading`, 300, errors);
        if (text) body.push({ kind: "heading", text });
      } else if (b.kind === "text") {
        checkOnlyKeys(b, textKeys, label, errors);
        const text = checkPlainText(b.text, `${label} paragraph`, 5000, errors);
        if (text) { body.push({ kind: "text", text }); paragraphCount++; }
      } else if (b.kind === "list") {
        checkOnlyKeys(b, listKeys, label, errors);
        if (!Array.isArray(b.items) || b.items.length === 0) { errors.push(`${label} list must contain at least one item`); return; }
        if (b.items.length > 100) errors.push(`${label} list must contain at most 100 items`);
        const items = b.items.map((it, j) => checkPlainText(it, `${label} item ${j + 1}`, 1000, errors));
        if (conv.listMode === "grouped") body.push({ kind: conv.listKind, items });
        else for (const text of items) body.push({ kind: conv.listKind, text });
      } else if (b.kind === "item" || (conv.listMode === "flat" && b.kind === conv.listKind)) {
        checkOnlyKeys(b, textKeys, label, errors);
        const text = checkPlainText(b.text, `${label} item`, 1000, errors);
        if (conv.listMode === "flat") body.push({ kind: conv.listKind, text });
        else {
          const prev = body[body.length - 1];
          if (prev && prev.kind === conv.listKind && Array.isArray(prev.items)) prev.items.push(text);
          else body.push({ kind: conv.listKind, items: [text] });
        }
      } else {
        errors.push(`${label} has unsupported kind "${b.kind}"`);
      }
    });
    if (paragraphCount === 0) errors.push("Body must include at least one paragraph");
    if (body.length > 400) errors.push("Body expands to too many blocks");
  }

  if (errors.length) return { ok: false, errors, warnings, article: null, timestamp: 0 };
  const article = { slug, title };
  if (author || !ctx.conventions.omitsBlankAuthor) article.author = author;
  article.date = parsedDate.formatted;
  if (blog || !ctx.conventions.omitsBlogWhenFalse) article.blog = blog;
  article.image = image;
  article.body = body;
  return { ok: true, errors, warnings, article, timestamp: parsedDate.timestamp };
}

function insertArticle(articles, entry, timestamp) {
  const updated = articles.slice();
  if (!updated.length) return { updated: [entry], insertIndex: 0 };
  const first = parseDate(updated[0]?.date);
  const last = parseDate(updated[updated.length - 1]?.date);
  const ascending = Boolean(first && last && first.timestamp < last.timestamp);
  const idx = updated.findIndex((a) => {
    const d = parseDate(a?.date);
    return d && (ascending ? d.timestamp >= timestamp : d.timestamp <= timestamp);
  });
  const insertIndex = idx === -1 ? updated.length : idx;
  updated.splice(insertIndex, 0, entry);
  return { updated, insertIndex };
}

export function importArticle(draftPath, options = {}) {
  const rootDir = path.resolve(options.rootDir || process.cwd());
  const write = Boolean(options.write);
  const articlesPath = path.join(rootDir, "content", "articles.json");
  const fail = (msg) => ({ ok: false, written: false, dryRun: !write, errors: [msg], warnings: [], article: null, articlesPath, insertIndex: -1, conventions: null });
  let articlesRaw;
  let articles;
  let routeCtx;
  let draft;
  try {
    const loaded = readJsonStrict(articlesPath, "content/articles.json");
    articlesRaw = loaded.raw;
    articles = loaded.parsed;
    if (!Array.isArray(articles)) return fail("content/articles.json must contain an array");
    routeCtx = collectRoutes(rootDir, articles);
    draft = readJsonStrict(path.resolve(draftPath), "draft", MAX_DRAFT_BYTES).parsed;
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }
  const conventions = detectArticleConventions(articles, rootDir);
  const res = validateDraft(draft, { rootDir, articles, ...routeCtx, conventions }, { allowSharedImage: Boolean(options.allowSharedImage) });
  if (!res.ok) return { ...res, written: false, dryRun: !write, articlesPath, insertIndex: -1, conventions };
  const { updated, insertIndex } = insertArticle(articles, res.article, res.timestamp);
  if (!write) return { ...res, written: false, dryRun: true, articlesPath, insertIndex, conventions };

  const indentMatch = /\n([ \t]+)"/.exec(articlesRaw);
  const indent = indentMatch ? indentMatch[1] : "  ";
  const eol = articlesRaw.includes("\r\n") ? "\r\n" : "\n";
  const payload = JSON.stringify(updated, null, indent).replace(/\n/g, eol) + eol;
  const tmp = path.join(path.dirname(articlesPath), `.articles.${process.pid}.${Date.now()}.tmp`);
  try {
    writeFileSync(tmp, payload, "utf8");
    renameSync(tmp, articlesPath);
  } catch (err) {
    try { unlinkSync(tmp); } catch {}
    return fail(`Could not update content/articles.json (${err instanceof Error ? err.message : String(err)})`);
  }
  return { ...res, written: true, dryRun: false, articlesPath, insertIndex, conventions };
}

function parseArgs(argv) {
  const opts = { draftPath: "", write: false, rootDir: "", allowSharedImage: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--write") opts.write = true;
    else if (arg === "--allow-shared-image") opts.allowSharedImage = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--root") {
      if (i + 1 >= argv.length) return { error: "Missing directory after --root" };
      opts.rootDir = argv[++i];
    } else if (arg.startsWith("-")) return { error: `Unknown option ${arg}` };
    else if (opts.draftPath) return { error: `Unexpected extra argument ${arg}` };
    else opts.draftPath = arg;
  }
  return { opts };
}

const USAGE = "Usage node scripts/import-article.mjs <draft.json> [--write] [--root <dir>] [--allow-shared-image]";

export function runCli(argv, io = { out: console.log, err: console.error }) {
  const parsed = parseArgs(argv);
  if (parsed.error) { io.err(parsed.error); io.err(USAGE); return 1; }
  const { opts } = parsed;
  if (opts.help) { io.out(USAGE); return 0; }
  if (!opts.draftPath) { io.err("Missing draft JSON file path"); io.err(USAGE); return 1; }
  const res = importArticle(opts.draftPath, { write: opts.write, rootDir: opts.rootDir || process.cwd(), allowSharedImage: opts.allowSharedImage });
  for (const w of res.warnings) io.err(`Warning - ${w}`);
  if (!res.ok) {
    io.err("Import check failed");
    for (const e of res.errors) io.err(`- ${e}`);
    return 1;
  }
  const kind = res.article.blog === false || !Object.hasOwn(res.article, "blog") ? "Press release" : "Blog post";
  const mode = res.written ? "Added" : "Dry run passed for";
  io.out(`${mode} ${kind} "${res.article.title}" (/${res.article.slug}/, ${res.article.date}, image ${res.article.image})`);
  io.out(res.written ? "Updated content/articles.json. Rebuild to generate the page and search entry." : "No files changed. Re-run with --write to add this article to content/articles.json.");
  return 0;
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]); }
  catch { return fileURLToPath(import.meta.url) === path.resolve(process.argv[1]); }
}

if (isMainModule()) process.exitCode = runCli(process.argv.slice(2));
