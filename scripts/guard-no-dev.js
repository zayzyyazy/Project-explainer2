#!/usr/bin/env node
/** Prevent `next build` from clobbering a running dev server's .next cache. */
const { execSync } = require("child_process");

const PORT = process.env.PORT || 3456;

let portInUse = false;
try {
  const out = execSync(`lsof -ti :${PORT} 2>/dev/null || true`, { encoding: "utf8" }).trim();
  portInUse = out.length > 0;
} catch {
  portInUse = false;
}

if (portInUse) {
  console.error(
    `\n❌ Cannot run 'npm run build' while dev server is running on port ${PORT}.\n` +
      `   Concurrent build + dev corrupts .next and causes "Cannot find module './NNN.js'" errors.\n` +
      `   Stop dev first (Ctrl+C), or use: npm run dev:clean\n`,
  );
  process.exit(1);
}
