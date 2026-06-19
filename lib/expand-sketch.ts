/** Compact structural sketch of a source file — for Expand synthesis, not function catalogs. */

const ENTRY_MARKERS =
  /^(export\s+default\s+)?(async\s+)?(function|class)\s+\w+|^def\s+\w+|^class\s+\w+|@(app|router)\.|\.(get|post|put|patch|delete|route)\s*\(|if\s+__name__\s*==|streamlit\.|@click\.|@app\.command|FastAPI\(|APIRouter\(/;

const ROUTE_LINE =
  /(@(app|router|bp)\.|\.(get|post|put|patch|delete|route)\s*\(|path\s*[:=]\s*['"`]|router\.(get|post))/i;

export function sketchSourceFile(content: string, relPath: string, maxLines = 28): string {
  const lines = content.split("\n");
  const picked: string[] = [];
  const ext = relPath.split(".").pop()?.toLowerCase() ?? "";

  for (let i = 0; i < lines.length && picked.length < maxLines; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) continue;

    const isMarker = ENTRY_MARKERS.test(trimmed) || ROUTE_LINE.test(trimmed);
    if (!isMarker) continue;

    picked.push(trimmed.length > 120 ? `${trimmed.slice(0, 117)}…` : trimmed);

    // Pull one-line docstring / comment right below
    if (i + 1 < lines.length && picked.length < maxLines) {
      const next = lines[i + 1].trim();
      if (
        next.startsWith('"""') ||
        next.startsWith("'''") ||
        next.startsWith("//") ||
        next.startsWith("#")
      ) {
        const doc = next.replace(/^['"`#/\s]+|['"`]+$/g, "").slice(0, 100);
        if (doc) picked.push(`  → ${doc}`);
      }
    }
  }

  if (picked.length >= 3) {
    return picked.join("\n");
  }

  // Fallback: first non-empty substantive block
  const fallback = lines
    .filter((l) => l.trim() && !l.trim().startsWith("import ") && !l.trim().startsWith("from "))
    .slice(0, 12)
    .map((l) => (l.length > 100 ? `${l.slice(0, 97)}…` : l));
  return fallback.join("\n") || content.slice(0, 600);
}

export function isUtilityModule(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  return (
    /(^|\/)(utils?|helpers?|common|shared|lib)\//.test(lower) ||
    /_(helper|util|utils)\./.test(lower) ||
    /normalize_|sanitize_|format_/.test(lower)
  );
}

export function isEntryPoint(relPath: string): boolean {
  const base = relPath.split("/").pop()?.toLowerCase() ?? "";
  const lower = relPath.toLowerCase();
  if (["main.py", "app.py", "server.py", "index.py", "cli.py", "wsgi.py", "asgi.py"].includes(base)) {
    return true;
  }
  if (["main.rs", "main.go", "index.ts", "index.js", "server.ts", "server.js"].includes(base)) {
    return true;
  }
  if (/^src\/main\.rs$/.test(lower)) return true;
  if (/\/(pages?|views?|routes?|handlers?|controllers?|api)\//.test(lower)) return true;
  if (/\/app\/.*\/page\.(tsx|jsx)$/.test(lower)) return true;
  if (/\/app\/api\/.*\/route\.(ts|js)$/.test(lower)) return true;
  if (base === "streamlit_app.py" || lower.includes("streamlit")) return true;
  return false;
}
