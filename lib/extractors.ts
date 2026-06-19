import type { FileIndexEntry, SelectedFile } from "./types";

export interface StructuredHints {
  packageScripts: Record<string, string>;
  dependencies: string[];
  envVars: string[];
  routes: string[];
  prismaModels: string[];
  agentNodes: string[];
  runReadiness: {
    hasReadme: boolean;
    hasEnvExample: boolean;
    hasTests: boolean;
    hasDockerfile: boolean;
    hasCiConfig: boolean;
    hasLockfile: boolean;
  };
  readmeVsCodeGaps: string[];
}

const DEP_LABELS: Record<string, string> = {
  next: "Next.js",
  react: "React",
  vue: "Vue",
  express: "Express",
  fastify: "Fastify",
  "@tauri-apps/api": "Tauri",
  electron: "Electron",
  "@prisma/client": "Prisma",
  prisma: "Prisma",
  mongoose: "MongoDB/Mongoose",
  mongodb: "MongoDB",
  "@supabase/supabase-js": "Supabase",
  stripe: "Stripe",
  "next-auth": "Auth (NextAuth)",
  "@clerk/nextjs": "Auth (Clerk)",
  openai: "OpenAI SDK",
  "@anthropic-ai/sdk": "Anthropic SDK",
  "@langchain/langgraph": "LangGraph",
  "@langchain/core": "LangChain",
  crewai: "CrewAI",
  "@band-ai/sdk": "Band AI",
  bullmq: "BullMQ",
  ioredis: "Redis",
  redis: "Redis",
  zod: "Zod",
  "drizzle-orm": "Drizzle",
  "@modelcontextprotocol/sdk": "MCP",
  n8n: "n8n",
  vite: "Vite",
  "@vitejs/plugin-react": "Vite",
};

export function parseDependenciesFromPackageJson(content: string): string[] {
  try {
    const pkg = JSON.parse(content) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
    const names = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ];
    const labels = new Set<string>();
    for (const name of names) {
      const lower = name.toLowerCase();
      if (DEP_LABELS[name] || DEP_LABELS[lower]) {
        labels.add(DEP_LABELS[name] ?? DEP_LABELS[lower]!);
        continue;
      }
      if (lower.includes("langgraph")) labels.add("LangGraph");
      if (lower.includes("prisma")) labels.add("Prisma");
      if (lower.includes("supabase")) labels.add("Supabase");
      if (lower.includes("stripe")) labels.add("Stripe");
      if (lower.includes("mongodb")) labels.add("MongoDB");
      if (lower.includes("openai")) labels.add("OpenAI SDK");
      if (lower.includes("anthropic")) labels.add("Anthropic SDK");
      if (lower.includes("bullmq")) labels.add("BullMQ");
      if (lower.includes("fastify")) labels.add("Fastify");
      if (lower.includes("express")) labels.add("Express");
    }
    return [...labels].sort();
  } catch {
    return [];
  }
}

export function parsePackageScripts(content: string): Record<string, string> {
  try {
    const pkg = JSON.parse(content) as { scripts?: Record<string, string> };
    return pkg.scripts ?? {};
  } catch {
    return {};
  }
}

export function extractEnvVars(content: string): string[] {
  const vars: string[] = [];
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const m = trimmed.match(/^([A-Z][A-Z0-9_]*)\s*=/);
    if (m) vars.push(m[1]);
  }
  return vars;
}

/** Infer HTTP routes from source text and Next.js app-router file paths. */
export function extractRoutes(
  files: SelectedFile[],
  index: FileIndexEntry[],
): string[] {
  const routes = new Set<string>();

  for (const f of files) {
    const text = f.content;
    // Fastify / Express style
    for (const m of text.matchAll(
      /\.(?:get|post|put|patch|delete|all)\s*\(\s*['"`]([^'"`]+)['"`]/gi,
    )) {
      routes.add(m[1]);
    }
    // Next.js route export in file
    for (const m of text.matchAll(
      /export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)\b/gi,
    )) {
      const path = nextAppRouteFromFile(f.relPath);
      if (path) routes.add(`${m[1].toUpperCase()} ${path}`);
    }
  }

  // Next.js app router paths from index even if body not read
  for (const e of index) {
    const p = nextAppRouteFromFile(e.relPath);
    if (p) routes.add(`ROUTE ${p}`);
  }

  return [...routes].sort().slice(0, 40);
}

function nextAppRouteFromFile(relPath: string): string | null {
  const normalized = relPath.replace(/\\/g, "/");
  const m = normalized.match(
    /^(?:src\/)?app(\/.*)\/route\.(ts|tsx|js|jsx)$/i,
  );
  if (!m) return null;
  let route = m[1] || "/";
  route = route.replace(/\/\([^)]+\)/g, ""); // remove route groups
  return route || "/";
}

export function extractPrismaModels(content: string): string[] {
  const models: string[] = [];
  for (const m of content.matchAll(/^model\s+(\w+)\s*\{/gm)) {
    models.push(m[1]);
  }
  return models;
}

export function extractAgentNodes(files: SelectedFile[]): string[] {
  const nodes = new Set<string>();
  for (const f of files) {
    if (!/\/agents?\//i.test(f.relPath)) continue;
    for (const m of f.content.matchAll(/\.addNode\s*\(\s*['"`]([^'"`]+)['"`]/g)) {
      nodes.add(m[1]);
    }
    for (const m of f.content.matchAll(
      /export\s+(?:async\s+)?function\s+(\w+Node)\s*\(/g,
    )) {
      nodes.add(m[1]);
    }
    if (f.relPath.includes("/nodes/")) {
      const base = f.relPath.split("/").pop()?.replace(/\.\w+$/, "");
      if (base) nodes.add(base);
    }
  }
  return [...nodes].sort();
}

export function detectRunReadiness(
  index: FileIndexEntry[],
  readmePresent: boolean,
): StructuredHints["runReadiness"] {
  const paths = index.map((e) => e.relPath.toLowerCase());
  return {
    hasReadme: readmePresent,
    hasEnvExample: paths.some((p) => p.endsWith(".env.example") || p === ".env.sample"),
    hasTests: paths.some((p) =>
      /(?:^|\/)(?:test|tests|__tests__|spec)\//.test(p) ||
      /\.(test|spec)\.(ts|tsx|js|jsx)$/.test(p),
    ),
    hasDockerfile: paths.some((p) => p === "dockerfile" || p.endsWith("/dockerfile")),
    hasCiConfig: paths.some((p) =>
      p.startsWith(".github/workflows/") || p.includes("gitlab-ci"),
    ),
    hasLockfile: paths.some((p) =>
      ["package-lock.json", "yarn.lock", "pnpm-lock.yaml", "cargo.lock"].includes(p),
    ),
  };
}

export function inferReadmeGaps(
  readmeContent: string | undefined,
  hints: Pick<StructuredHints, "routes" | "dependencies" | "envVars" | "prismaModels">,
): string[] {
  const gaps: string[] = [];
  if (!readmeContent?.trim()) {
    gaps.push("No README content available");
    return gaps;
  }
  const lower = readmeContent.toLowerCase();
  if (hints.routes.length > 0 && !/route|endpoint|api|webhook/i.test(lower)) {
    gaps.push(`README does not mention routes/endpoints but code defines: ${hints.routes.slice(0, 4).join(", ")}`);
  }
  if (hints.envVars.length > 0 && !/env|environment|config/i.test(lower)) {
    gaps.push(`README omits env setup but .env.example lists: ${hints.envVars.slice(0, 5).join(", ")}`);
  }
  if (hints.prismaModels.length > 0 && !/database|prisma|schema|postgres/i.test(lower)) {
    gaps.push(`README does not document database but Prisma models exist: ${hints.prismaModels.join(", ")}`);
  }
  if (hints.dependencies.includes("LangGraph") && !/agent|langgraph|workflow/i.test(lower)) {
    gaps.push("README does not explain agent workflow but LangGraph is a dependency");
  }
  if (hints.dependencies.includes("BullMQ") && !/queue|worker|redis|bull/i.test(lower)) {
    gaps.push("README does not mention queue/worker setup but BullMQ is a dependency");
  }
  return gaps.slice(0, 6);
}

export function buildStructuredHints(
  index: FileIndexEntry[],
  selectedFiles: SelectedFile[],
  readmePresent: boolean,
): StructuredHints {
  const pkgFile = selectedFiles.find((f) => f.relPath === "package.json");
  const envFile = selectedFiles.find((f) =>
    /\.env\.example$/i.test(f.relPath) || f.relPath === ".env.sample",
  );
  const prismaFile = selectedFiles.find((f) =>
    f.relPath.endsWith("prisma/schema.prisma") || f.relPath.endsWith("schema.prisma"),
  );
  const readmeFile = selectedFiles.find((f) =>
    /^readme(\.md)?$/i.test(f.relPath.split("/").pop() ?? ""),
  );

  const dependencies = pkgFile
    ? parseDependenciesFromPackageJson(pkgFile.content)
    : [];
  const packageScripts = pkgFile ? parsePackageScripts(pkgFile.content) : {};
  const envVars = envFile ? extractEnvVars(envFile.content) : [];
  const routes = extractRoutes(selectedFiles, index);
  const prismaModels = prismaFile ? extractPrismaModels(prismaFile.content) : [];
  const agentNodes = extractAgentNodes(selectedFiles);
  const runReadiness = detectRunReadiness(index, readmePresent);

  const readmeVsCodeGaps = inferReadmeGaps(readmeFile?.content, {
    dependencies,
    envVars,
    routes,
    prismaModels,
  });

  return {
    packageScripts,
    dependencies,
    envVars,
    routes,
    prismaModels,
    agentNodes,
    runReadiness,
    readmeVsCodeGaps,
  };
}
