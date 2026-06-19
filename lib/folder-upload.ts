/** Paths skipped when uploading a project folder (keep in sync with scanner IGNORE_DIRS). */
const SKIP_DIR_NAMES = new Set([
  "node_modules", ".git", "dist", "build", ".next", "coverage",
  "venv", ".venv", "__pycache__", "target", ".turbo", ".nuxt",
  ".output", "Pods", ".cache", "vendor", ".svn", ".hg",
]);

const MAX_FOLDER_FILES = 800;

export function shouldSkipUploadPath(relPath: string): boolean {
  const normalized = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..")) return true;
  const parts = normalized.split("/");
  return parts.some((p) => SKIP_DIR_NAMES.has(p) || p === ".DS_Store");
}

export function isFolderFileList(files: FileList | File[]): boolean {
  const arr = Array.from(files);
  if (arr.length === 0) return false;
  if (arr.length > 1) return true;
  const path = (arr[0] as File & { webkitRelativePath?: string }).webkitRelativePath;
  return Boolean(path && path.includes("/"));
}

export function buildFolderFormData(
  files: FileList | File[],
): { formData: FormData; label: string } | { error: string } {
  const arr = Array.from(files);
  const filtered = arr.filter((f) => {
    const path =
      (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    return !shouldSkipUploadPath(path);
  });

  if (filtered.length === 0) {
    return { error: "No project files found (node_modules and .git are skipped)" };
  }

  const capped = filtered.slice(0, MAX_FOLDER_FILES);
  const formData = new FormData();
  let label = "project";

  for (const f of capped) {
    const path =
      (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    if (label === "project") {
      label = path.split("/")[0] || f.name;
    }
    formData.append("paths", path);
    formData.append("files", f);
  }

  formData.append("uploadType", "folder");
  formData.append("folderName", label);

  if (filtered.length > MAX_FOLDER_FILES) {
    formData.append("truncated", "1");
  }

  return { formData, label };
}
