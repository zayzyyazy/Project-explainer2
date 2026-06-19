import { NextRequest, NextResponse } from "next/server";
import { aiConfigFromInput } from "@/lib/ai-config";
import {
  analyzeSample,
  analyzeUploadedFiles,
  analyzeZipBuffer,
  materializeUploadedFiles,
  scanFolderRoot,
} from "@/lib/analyze";
import { classifyArchetype } from "@/lib/archetype";
import { shouldSkipUploadPath } from "@/lib/folder-upload";
import { scanProject } from "@/lib/scanner";
import { samplePath, SAMPLES } from "@/lib/samples";
import fs from "fs";

export const maxDuration = 120;

function aiFromForm(form: FormData) {
  return aiConfigFromInput({
    provider: String(form.get("aiProvider") ?? ""),
    apiKey: String(form.get("apiKey") ?? ""),
    model: String(form.get("model") ?? ""),
    baseUrl: String(form.get("baseUrl") ?? ""),
  });
}

async function folderEntriesFromForm(form: FormData) {
  const paths = form.getAll("paths");
  const blobs = form.getAll("files");
  const entries: { relPath: string; buffer: Buffer }[] = [];
  const count = Math.min(paths.length, blobs.length);
  for (let i = 0; i < count; i++) {
    const relPath = String(paths[i] ?? "");
    const blob = blobs[i];
    if (!(blob instanceof Blob) || !relPath || shouldSkipUploadPath(relPath)) continue;
    entries.push({
      relPath,
      buffer: Buffer.from(await blob.arrayBuffer()),
    });
  }
  return entries;
}

export async function GET(req: NextRequest) {
  const sampleId = req.nextUrl.searchParams.get("sampleId");
  const scanOnly = req.nextUrl.searchParams.get("scanOnly") === "1";

  if (scanOnly && sampleId) {
    const root = samplePath(sampleId);
    const scan = scanProject(root);
    let pkgLower = "";
    const pkg = scan.selectedFiles.find((f) => f.relPath === "package.json");
    if (pkg) pkgLower = pkg.content.toLowerCase();
    const archetype = classifyArchetype(
      scan.fileIndex,
      scan.detectedStack,
      pkgLower,
      scan.structuredHints,
    );
    return NextResponse.json({ ok: true, sampleId, archetype, scan });
  }

  return NextResponse.json({ samples: SAMPLES });
}

export async function POST(req: NextRequest) {
  const scanOnly = req.nextUrl.searchParams.get("scanOnly") === "1";
  try {
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const body = await req.json();
      const sampleId = body?.sampleId as string | undefined;
      if (!sampleId) {
        return NextResponse.json({ ok: false, error: "sampleId required" }, { status: 400 });
      }
      const ai = aiConfigFromInput(body?.ai);
      const result = await analyzeSample(sampleId, ai);
      return NextResponse.json(result);
    }

    const form = await req.formData();
    const ai = aiFromForm(form);
    const uploadType = String(form.get("uploadType") ?? "zip");

    if (uploadType === "folder") {
      const folderName = String(form.get("folderName") ?? "project");
      const entries = await folderEntriesFromForm(form);

      if (entries.length === 0) {
        return NextResponse.json(
          { ok: false, error: "No valid files in folder upload" },
          { status: 400 },
        );
      }

      if (scanOnly) {
        const { tmpRoot, projectRoot, written } = materializeUploadedFiles(entries);
        try {
          const result = scanFolderRoot(projectRoot, `folder:${folderName}`, written);
          return NextResponse.json(result);
        } finally {
          fs.rmSync(tmpRoot, { recursive: true, force: true });
        }
      }

      const result = await analyzeUploadedFiles(entries, folderName, ai);
      return NextResponse.json(result);
    }

    const file = form.get("file");
    if (!(file instanceof Blob)) {
      return NextResponse.json(
        { ok: false, error: "ZIP file or project folder required" },
        { status: 400 },
      );
    }
    const name = file instanceof File ? file.name : "upload.zip";
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await analyzeZipBuffer(buffer, name, ai);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
