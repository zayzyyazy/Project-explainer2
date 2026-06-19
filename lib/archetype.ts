import type { StructuredHints } from "./extractors";
import type { ArchetypeResult, FileIndexEntry, ProjectArchetype } from "./types";

type Rule = {
  archetype: ProjectArchetype;
  weight: number;
  test: (ctx: Ctx) => boolean;
  signal: string;
};

interface Ctx {
  paths: string[];
  pathLower: string;
  stack: string[];
  pkgLower: string;
  hints: StructuredHints | null;
}

function ctxFrom(
  index: FileIndexEntry[],
  stack: string[],
  pkgLower: string,
  hints: StructuredHints | null,
): Ctx {
  const paths = index.map((e) => e.relPath);
  const routeText = (hints?.routes ?? []).join("\n").toLowerCase();
  return {
    paths,
    pathLower: `${paths.join("\n")}\n${routeText}`.toLowerCase(),
    stack,
    pkgLower,
    hints,
  };
}

const RULES: Rule[] = [
  {
    archetype: "Multi-Agent Workflow",
    weight: 10,
    test: (c) =>
      c.stack.some((s) => /langgraph|crewai|band ai/i.test(s)) ||
      /supervisor|handoff|multi.?agent|orchestrat/i.test(c.pathLower) ||
      (c.pathLower.includes("/agents/") && c.pathLower.includes("workflow")) ||
      (c.hints?.agentNodes?.length ?? 0) >= 2,
    signal: "Multi-agent orchestration patterns",
  },
  {
    archetype: "AI Agent / Assistant",
    weight: 8,
    test: (c) =>
      (c.pathLower.includes("/agent") && !c.pathLower.includes("/agents/workflow")) ||
      c.pkgLower.includes("openai") ||
      c.pkgLower.includes("anthropic") ||
      /system.?prompt|tool.?call/i.test(c.pathLower),
    signal: "Single agent / LLM tool patterns",
  },
  {
    archetype: "MCP / Tool Server",
    weight: 9,
    test: (c) =>
      c.pathLower.includes("mcp") ||
      c.pkgLower.includes("modelcontextprotocol") ||
      /tool.?server|mcp-server/i.test(c.pathLower) ||
      c.stack.includes("MCP"),
    signal: "MCP or tool server layout",
  },
  {
    archetype: "Automation / Integration",
    weight: 9,
    test: (c) =>
      c.stack.includes("n8n") ||
      c.stack.includes("BullMQ") ||
      /webhook|cron|worker|queue|zapier|trigger|handlers\//i.test(c.pathLower) ||
      (c.hints?.routes ?? []).some((r) => /webhook/i.test(r)),
    signal: "Webhook/worker automation patterns",
  },
  {
    archetype: "Desktop / Local App",
    weight: 9,
    test: (c) =>
      c.stack.some((s) => /tauri|electron/i.test(s)) ||
      c.pathLower.includes("tauri.conf"),
    signal: "Desktop shell (Tauri/Electron)",
  },
  {
    archetype: "API / Service",
    weight: 8,
    test: (c) => {
      const hasApiPath = /\/api\/|\/routes\/|openapi|swagger|\/handlers\//i.test(c.pathLower);
      const hasWebhookRoute = (c.hints?.routes ?? []).some((r) => /webhook|\/health/i.test(r));
      const hasMinimalUi = !c.stack.includes("React") && !c.pathLower.includes("/components/");
      const hasServer = c.stack.some((s) => /express|fastify|go/i.test(s));
      return (hasApiPath || hasWebhookRoute) && (hasMinimalUi || hasServer);
    },
    signal: "API-first layout, minimal UI",
  },
  {
    archetype: "Web SaaS",
    weight: 7,
    test: (c) =>
      (c.stack.includes("Next.js") || c.stack.includes("React")) &&
      (/dashboard|billing|auth|onboarding|pricing/i.test(c.pathLower) ||
        c.stack.some((s) => /stripe|auth|supabase|prisma/i.test(s)) ||
        (c.hints?.routes ?? []).some((r) => /dashboard|pricing/i.test(r))),
    signal: "Web app with SaaS signals",
  },
  {
    archetype: "Internal Tool",
    weight: 6,
    test: (c) =>
      /internal|admin|ops|backoffice/i.test(c.pathLower) &&
      !/pricing|marketing|landing/i.test(c.pathLower),
    signal: "Internal/admin tooling signals",
  },
  {
    archetype: "Data / Analytics",
    weight: 7,
    test: (c) =>
      /notebook|pipeline|etl|dbt|analytics|warehouse/i.test(c.pathLower),
    signal: "Data pipeline / analytics layout",
  },
  {
    archetype: "Monorepo / Platform",
    weight: 8,
    test: (c) =>
      /turbo\.json|nx\.json|pnpm-workspace|lerna/i.test(c.pathLower) ||
      (c.paths.filter((p) => p.startsWith("apps/") || p.startsWith("packages/")).length >= 3),
    signal: "Monorepo workspace layout",
  },
];

const HINTS: Record<ProjectArchetype, string[]> = {
  "Web SaaS": [
    "Emphasize user journeys, auth flows, and what seems production-ready vs prototype.",
    "Infer ICP and monetization from routes, pricing pages, and integrations.",
    "Use structured_hints.routes and prismaModels for concrete feature mapping.",
  ],
  "API / Service": [
    "Map endpoints from structured_hints.routes — list each route and its purpose.",
    "Clarify who calls this and what breaks if it fails.",
  ],
  "AI Agent / Assistant": [
    "Explain the agent loop: input → reasoning → tools → output.",
    "Flag tool reliability risks and missing eval harnesses.",
  ],
  "Multi-Agent Workflow": [
    "Map agent roles using structured_hints.agentNodes, handoffs, and shared state.",
    "Highlight where customer-facing success can diverge from backend truth.",
  ],
  "Automation / Integration": [
    "Trace triggers from structured_hints.routes, queue side effects, and external systems.",
    "Note idempotency, retries, webhook signature verification, and failure handling gaps.",
    "Use structured_hints.envVars for required secrets (REDIS, webhook secrets).",
  ],
  "Internal Tool": [
    "Identify the internal user and the manual process replaced.",
    "Note auth boundaries and operational risks.",
  ],
  "Desktop / Local App": [
    "Explain local vs cloud boundaries and data storage.",
    "Note distribution and update mechanics.",
  ],
  "MCP / Tool Server": [
    "List exposed tools, schemas, and intended clients.",
    "Clarify trust boundaries and auth.",
  ],
  "Data / Analytics": [
    "Explain data sources, transforms, and outputs.",
    "Note freshness, lineage, and quality risks.",
  ],
  "Monorepo / Platform": [
    "Separate apps/packages and how they depend on each other.",
    "Identify the primary user-facing surface.",
  ],
  Unknown: [
    "Classify from README and file layout; state uncertainty clearly.",
    "Lean heavily on structured_hints — routes, dependencies, envVars.",
  ],
};

export function classifyArchetype(
  index: FileIndexEntry[],
  stack: string[],
  pkgLower = "",
  hints: StructuredHints | null = null,
): ArchetypeResult {
  const ctx = ctxFrom(index, stack, pkgLower, hints);
  const scores = new Map<ProjectArchetype, number>();
  const signals: string[] = [];

  for (const rule of RULES) {
    if (rule.test(ctx)) {
      scores.set(rule.archetype, (scores.get(rule.archetype) ?? 0) + rule.weight);
      signals.push(rule.signal);
    }
  }

  let archetype: ProjectArchetype = "Unknown";
  let best = 0;
  for (const [a, s] of scores) {
    if (s > best) { best = s; archetype = a; }
  }

  if (archetype === "Unknown" && stack.includes("Next.js") && stack.includes("React")) {
    archetype = "Web SaaS";
    best = Math.max(best, 6);
  }
  if (archetype === "Unknown" && stack.includes("Python")) {
    archetype = "API / Service";
    best = Math.max(best, 6);
  }
  if (archetype === "Unknown" && stack.includes("Fastify") && (hints?.routes?.length ?? 0) > 0) {
    archetype = "Automation / Integration";
    best = Math.max(best, 7);
  }

  const confidence: ArchetypeResult["confidence"] =
    best >= 9 ? "high" : best >= 6 ? "medium" : "low";

  return {
    archetype,
    confidence,
    signals: [...new Set(signals)].slice(0, 6),
    analysisHints: HINTS[archetype],
  };
}
