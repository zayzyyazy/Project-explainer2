import fs from "fs";
import path from "path";
import { buildStructuredHints } from "./extractors";
import type { FileIndexEntry, ScanResult, SelectedFile } from "./types";

const MAX_SINGLE_FILE_CHARS = 14_000;
const MAX_TOTAL_AI_CHARS = 46_000;
const MAX_FILES_READ_CONTENT = 20;
const INDEX_MAX_DEPTH = 4;
const MAX_INDEX_PATHS = 120;

const IGNORE_DIRS = new Set([
  "node_modules", ".git", "dist", "build", ".next", "coverage",
  "venv", ".venv", "__pycache__", "target", ".turbo", ".nuxt",
  ".output", "Pods", ".cache", "vendor", ".svn", ".hg",
]);

const README_CANDIDATES = [
  "README.md", "Readme.md", "readme.md", "README.MD", "README.rst", "README",
];

const CONFIG_PRIORITY = [
  "package.json",
  ".env.example",
  ".env.sample",
  "pyproject.toml",
  "requirements.txt",
  "Cargo.toml",
  "tsconfig.json",
  "tauri.conf.json",
  "docker-compose.yml",
  "Dockerfile",
];

const BINARY_EXT = new Set([
  "png", "jpg", "jpeg", "gif", "webp", "ico", "pdf", "zip", "gz", "tar",
  "7z", "rar", "wasm", "exe", "dll", "so", "dylib", "bin", "mp4", "mov",
  "mp3", "wav", "ttf", "woff", "woff2", "eot", "sqlite", "db",
]);

function extensionOf(rel: string): string {
  return path.extname(rel).replace(/^\./, "").toLowerCase();
}

function isLockFile(name: string): boolean {
  return [
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
    "Cargo.lock", "poetry.lock", "Gemfile.lock",
  ].includes(name) || name.endsWith(".lock");
}

function isMinified(rel: string): boolean {
  const lower = rel.toLowerCase();
  return lower.includes(".min.") || lower.endsWith(".map");
}

function readTextLimited(root: string, rel: string, maxChars: number): string | null {
  const full = path.join(root, rel);
  try {
    const stat = fs.statSync(full);
    if (!stat.isFile() || stat.size > 1_200_000) return null;
    let s = fs.readFileSync(full, "utf8");
    const lines = s.split("\n").slice(0, 40);
    if (lines.some((l) => l.length > 8000)) return null;
    if (s.length > maxChars) {
      s = s.slice(0, maxChars) + "\n\n[TRUNCATED_BY_APP]";
    }
    return s;
  } catch {
    return null;
  }
}

function buildShallowIndex(root: string): { index: FileIndexEntry[]; truncated: boolean } {
  const index: FileIndexEntry[] = [];

  function walk(dir: string, depth: number) {
    if (depth > INDEX_MAX_DEPTH || index.length >= MAX_INDEX_PATHS) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (index.length >= MAX_INDEX_PATHS) break;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (IGNORE_DIRS.has(entry.name)) continue;
        walk(full, depth + 1);
      } else if (entry.isFile()) {
        const rel = path.relative(root, full).replace(/\\/g, "/");
        if (rel.split("/").some((seg) => IGNORE_DIRS.has(seg))) continue;
        const ext = extensionOf(rel);
        if (BINARY_EXT.has(ext)) continue;
        try {
          const stat = fs.statSync(full);
          index.push({ relPath: rel, extension: ext, size: stat.size });
        } catch { /* skip */ }
      }
    }
  }

  walk(root, 0);
  index.sort((a, b) => a.relPath.localeCompare(b.relPath));
  return { index, truncated: index.length >= MAX_INDEX_PATHS };
}

export function detectStack(root: string, index: FileIndexEntry[]): string[] {
  const signals = new Set<string>();
  const names = new Set(index.map((e) => e.relPath));

  for (const n of names) {
    const base = path.basename(n);
    if (base === "package.json") signals.add("Node / npm");
    if (base === "requirements.txt" || base === "Pipfile" || base === "pyproject.toml") signals.add("Python");
    if (base === "Cargo.toml") signals.add("Rust");
    if (base === "tauri.conf.json") signals.add("Tauri");
    if (base === "tsconfig.json") signals.add("TypeScript");
    if (n.endsWith("prisma/schema.prisma")) signals.add("Prisma");
    if (/next\.config\.(js|mjs|cjs|ts)$/i.test(n)) signals.add("Next.js");
    if (/vite\.config\.(ts|js|mts|cts)$/i.test(n)) signals.add("Vite");
    if (/docker-compose/i.test(n)) signals.add("Docker");
    if (base === "go.mod") signals.add("Go");
  }

  // Agent / automation signals from paths
  for (const n of names) {
    const lower = n.toLowerCase();
    if (lower.includes("langgraph") || lower.includes("@langchain/langgraph")) signals.add("LangGraph");
    if (lower.includes("crewai") || lower.includes("crew_ai")) signals.add("CrewAI");
    if (lower.includes("/mcp/") || lower.endsWith("mcp.json") || lower.includes("mcp-server")) signals.add("MCP");
    if (lower.includes("n8n")) signals.add("n8n");
    if (lower.includes(".cursor/") || lower.includes("skills/")) signals.add("Cursor/Skills");
    if (lower.includes("/agents/") || lower.includes("/agent/")) signals.add("Agent modules");
    if (lower.includes("supabase")) signals.add("Supabase");
    if (lower.includes("stripe")) signals.add("Stripe");
    if (lower.includes("openai") || lower.includes("anthropic")) signals.add("LLM SDK");
  }

  try {
    const pkgPath = path.join(root, "package.json");
    if (fs.existsSync(pkgPath)) {
      const lower = fs.readFileSync(pkgPath, "utf8").toLowerCase();
      if (lower.includes("\"next\"")) signals.add("Next.js");
      if (lower.includes("\"vite\"") || lower.includes("@vitejs")) signals.add("Vite");
      if (lower.includes("\"react\"")) signals.add("React");
      if (lower.includes("langgraph") || lower.includes("@langchain/langgraph")) signals.add("LangGraph");
      if (lower.includes("crewai")) signals.add("CrewAI");
      if (lower.includes("@band-ai")) signals.add("Band AI");
      if (lower.includes("express")) signals.add("Express");
      if (lower.includes("fastify")) signals.add("Fastify");
      if (lower.includes("electron")) signals.add("Electron");
      if (lower.includes("@tauri-apps")) signals.add("Tauri");
      if (lower.includes("prisma")) signals.add("Prisma");
      if (lower.includes("@supabase")) signals.add("Supabase");
      if (lower.includes("stripe")) signals.add("Stripe");
      if (lower.includes("next-auth") || lower.includes("@clerk")) signals.add("Auth");
    }
  } catch { /* ignore */ }

  const out = [...signals].sort();
  return out.length ? out : ["Unknown / generic"];
}

function selectReadmeFirstFiles(
  root: string,
  index: FileIndexEntry[],
): { files: SelectedFile[]; readmePresent: boolean; scanNotes: string } {
  const byRel = new Map(index.map((e) => [e.relPath, e]));
  const ordered: string[] = [];
  const seen = new Set<string>();

  const push = (p: string) => {
    if (!seen.has(p)) { seen.add(p); ordered.push(p); }
  };

  let readmePresent = false;
  for (const p of README_CANDIDATES) {
    if (byRel.has(p)) { push(p); readmePresent = true; break; }
  }
  if (!readmePresent) {
    for (const e of index) {
      const base = path.basename(e.relPath).toLowerCase();
      if (base === "readme.md" || base === "readme.rst") {
        push(e.relPath); readmePresent = true; break;
      }
    }
  }

  for (const p of CONFIG_PRIORITY) {
    if (byRel.has(p)) push(p);
  }
  // Any .env.example at shallow depth
  if (!seen.has(".env.example")) {
    for (const e of index) {
      if (e.relPath.endsWith(".env.example") || e.relPath === ".env.sample") {
        push(e.relPath);
        break;
      }
    }
  }

  // Priority source paths by archetype-relevant folders
  const priorityPatterns = [
    /^main\.py$/i, /^app\.py$/i, /^server\.py$/i, /^cli\.py$/i,
    /^src\/main\.rs$/i, /^src\/main\.py$/i,
    /^src\/app\//, /^app\//, /^src\/agents\//, /^agents\//,
    /^src\/api\//, /^api\//, /^routes\//, /^src\/handlers\//, /^handlers\//,
    /^src\/server\//, /^server\//, /^pages\//, /^views\//,
    /^lib\//, /^prisma\//, /^services\//, /^database\//,
    /\.env\.example$/, /server\.(js|ts)$/,
  ];
  const deprioritizePatterns = [/\/utils?\//i, /_helper\./i, /\/helpers?\//i];
  const codeCandidates = index
    .filter((e) => ["ts", "tsx", "js", "jsx", "py", "rs", "go", "prisma", "graphql"].includes(e.extension))
    .filter((e) => !isMinified(e.relPath))
    .sort((a, b) => {
      const score = (rel: string) => {
        let s = 0;
        if (priorityPatterns.some((re) => re.test(rel))) s -= 3;
        if (deprioritizePatterns.some((re) => re.test(rel))) s += 2;
        if (/^main\.|^app\.|^server\./i.test(path.basename(rel))) s -= 2;
        return s;
      };
      const diff = score(a.relPath) - score(b.relPath);
      if (diff !== 0) return diff;
      return a.size - b.size;
    });

  for (const e of codeCandidates) {
    if (ordered.length >= MAX_FILES_READ_CONTENT) break;
    push(e.relPath);
  }

  if (ordered.length < MAX_FILES_READ_CONTENT) {
    const mdCandidates = index
      .filter((e) => e.extension === "md" || e.extension === "txt")
      .filter((e) => !README_CANDIDATES.includes(e.relPath))
      .filter((e) => !isMinified(e.relPath))
      .sort((a, b) => a.size - b.size);
    for (const e of mdCandidates) {
      if (ordered.length >= MAX_FILES_READ_CONTENT) break;
      push(e.relPath);
    }
  }

  const out: SelectedFile[] = [];
  let totalChars = 0;
  const usedPaths: string[] = [];

  for (const rel of ordered.slice(0, MAX_FILES_READ_CONTENT)) {
    const base = path.basename(rel);
    if (isLockFile(base) || isMinified(rel)) continue;
    const content = readTextLimited(root, rel, MAX_SINGLE_FILE_CHARS);
    if (!content) continue;
    if (totalChars + content.length > MAX_TOTAL_AI_CHARS) break;
    totalChars += content.length;
    usedPaths.push(rel);
    out.push({ relPath: rel, content });
    if (out.length >= MAX_FILES_READ_CONTENT) break;
  }

  const scanNotes = usedPaths.length === 0
    ? "No readable README or config files in the first two folder levels."
    : `README-first scan (depth≤${INDEX_MAX_DEPTH}): ${usedPaths.length} file(s), ~${totalChars} chars — ${usedPaths.join(", ")}`;

  return { files: out, readmePresent, scanNotes };
}

export function scanProject(root: string): ScanResult {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    throw new Error("Path is not a folder");
  }

  const { index, truncated } = buildShallowIndex(root);
  let detectedStack = detectStack(root, index);
  const { files, readmePresent, scanNotes } = selectReadmeFirstFiles(root, index);

  const structuredHints = buildStructuredHints(index, files, readmePresent);
  if (structuredHints.dependencies.length) {
    const merged = new Set([...detectedStack, ...structuredHints.dependencies]);
    detectedStack = [...merged].sort();
  }

  if (files.length === 0) {
    throw new Error(
      "No README or stack config found in the top folder levels. Add README.md or package.json at the project root.",
    );
  }

  return {
    detectedStack,
    fileIndex: index,
    indexTruncated: truncated,
    selectedFiles: files,
    readmePresent,
    scanNotes,
    structuredHints,
  };
}

export function buildUserMessage(folderName: string, scan: ScanResult): string {
  const indexLines = scan.fileIndex.map(
    (e) => `${e.relPath} | ext:${e.extension} | ${e.size} bytes`,
  );
  return JSON.stringify({
    analysis_mode: "inheritance_desk_v2",
    folder_name: folderName,
    readme_present: scan.readmePresent,
    scan_notes: scan.scanNotes,
    detected_stack_signals: scan.detectedStack,
    file_index_truncated: scan.indexTruncated,
    indexed_files: indexLines,
    structured_hints: scan.structuredHints,
    selected_file_contents: scan.selectedFiles.map((f) => ({
      path: f.relPath,
      content: f.content,
    })),
  }, null, 2);
}
