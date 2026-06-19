import fs from "fs";
import path from "path";
import AdmZip from "adm-zip";
import os from "os";
import { aiConfigFromInput, type AiConfig } from "./ai-config";
import { classifyArchetype } from "./archetype";
import { callLlm } from "./llm";
import { buildUserMessage, scanProject } from "./scanner";
import { samplePath } from "./samples";
import { shouldSkipUploadPath } from "./folder-upload";
import type { AnalyzeResponse, SelectedFile } from "./types";

function toFileSnippets(files: SelectedFile[]): SelectedFile[] {
  return files.map((f) => ({
    relPath: f.relPath,
    content:
      f.content.length > 7_000
        ? `${f.content.slice(0, 7_000)}\n[truncated]`
        : f.content,
  }));
}

function scanPayload(scan: ReturnType<typeof scanProject>) {
  return {
    filesIndexed: scan.fileIndex.length,
    filesRead: scan.selectedFiles.length,
    stack: scan.detectedStack,
    scanNotes: scan.scanNotes,
    indexedPaths: scan.fileIndex.map((e) => e.relPath),
    structuredHints: scan.structuredHints,
    fileSnippets: toFileSnippets(scan.selectedFiles),
  };
}

export async function analyzeFolder(
  root: string,
  sourceLabel: string,
  ai?: Partial<AiConfig>,
): Promise<AnalyzeResponse> {
  const folderName = path.basename(root);
  const scan = scanProject(root);

  let pkgLower = "";
  try {
    const pkg = path.join(root, "package.json");
    if (fs.existsSync(pkg)) pkgLower = fs.readFileSync(pkg, "utf8").toLowerCase();
  } catch { /* ignore */ }

  const archetype = classifyArchetype(
    scan.fileIndex,
    scan.detectedStack,
    pkgLower,
    scan.structuredHints,
  );
  const userPayload = buildUserMessage(folderName, scan);
  const { report, raw } = await callLlm(userPayload, archetype, ai);

  // Nudge archetype from rules if model diverged wildly
  if (report.projectArchetype === "Unknown" && archetype.archetype !== "Unknown") {
    report.projectArchetype = archetype.archetype;
  }

  return {
    ok: true,
    source: sourceLabel,
    scan: scanPayload(scan),
    archetype,
    report,
    rawModelJson: raw,
  };
}

export async function analyzeSample(sampleId: string, ai?: Partial<AiConfig>): Promise<AnalyzeResponse> {
  return analyzeFolder(samplePath(sampleId), `sample:${sampleId}`, ai);
}

export async function analyzeZipBuffer(
  buffer: Buffer,
  filename: string,
  ai?: Partial<AiConfig>,
): Promise<AnalyzeResponse> {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "pe-analyze-"));
  try {
    const zip = new AdmZip(buffer);
    zip.extractAllTo(tmpRoot, true);
    const projectRoot = resolveProjectRoot(tmpRoot);
    return await analyzeFolder(projectRoot, `upload:${filename}`, ai);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

function resolveProjectRoot(tmpRoot: string): string {
  const entries = fs.readdirSync(tmpRoot, { withFileTypes: true });
  const dirs = entries.filter((e) => e.isDirectory() && !e.name.startsWith("."));
  const files = entries.filter((e) => e.isFile());
  if (dirs.length === 1 && files.length === 0) {
    return path.join(tmpRoot, dirs[0].name);
  }
  return tmpRoot;
}

export interface UploadedFileEntry {
  relPath: string;
  buffer: Buffer;
}

export interface MaterializedUpload {
  tmpRoot: string;
  projectRoot: string;
  written: number;
}

export function materializeUploadedFiles(entries: UploadedFileEntry[]): MaterializedUpload {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "pe-analyze-"));
  let written = 0;
  for (const { relPath, buffer } of entries) {
    const normalized = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!normalized || shouldSkipUploadPath(normalized)) continue;
    const dest = path.join(tmpRoot, normalized);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buffer);
    written += 1;
  }
  if (written === 0) {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
    throw new Error("No valid project files in folder upload");
  }
  return { tmpRoot, projectRoot: resolveProjectRoot(tmpRoot), written };
}

export function scanFolderRoot(root: string, sourceLabel: string, filesWritten = 0) {
  const scan = scanProject(root);
  let pkgLower = "";
  try {
    const pkg = path.join(root, "package.json");
    if (fs.existsSync(pkg)) pkgLower = fs.readFileSync(pkg, "utf8").toLowerCase();
  } catch { /* ignore */ }
  const archetype = classifyArchetype(
    scan.fileIndex,
    scan.detectedStack,
    pkgLower,
    scan.structuredHints,
  );
  return {
    ok: true as const,
    source: sourceLabel,
    filesWritten,
    projectRoot: path.basename(root),
    scan: scanPayload(scan),
    archetype,
  };
}

export async function analyzeUploadedFiles(
  entries: UploadedFileEntry[],
  folderName: string,
  ai?: Partial<AiConfig>,
): Promise<AnalyzeResponse> {
  const { tmpRoot, projectRoot } = materializeUploadedFiles(entries);
  try {
    return await analyzeFolder(projectRoot, `folder:${folderName}`, ai);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}
