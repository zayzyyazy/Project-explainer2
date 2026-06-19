import type { AnalyzeResponse, IntelligenceReport, SelectedFile } from "./types";
import { isEntryPoint, isUtilityModule, sketchSourceFile } from "./expand-sketch";

const ASPECT_PATTERNS: Record<string, RegExp[]> = {
  product: [/readme/i, /CLAUDE/i, /AGENTS/i, /docs?\//i],
  stack: [/package\.json$/i, /Cargo\.toml$/i, /pyproject/i, /requirements\.txt$/i, /tsconfig/i, /prisma\/schema/i, /go\.mod$/i],
  architecture: [/\/src\//i, /\/lib\//i, /\/app\//i, /main\.(rs|ts|py|go)/i, /routes?\//i, /services?\//i, /database\//i],
  "app-use": [
    /main\.py$/i,
    /app\.py$/i,
    /server\.py$/i,
    /streamlit/i,
    /page\.(tsx|jsx|vue)/i,
    /route\.(ts|js)/i,
    /routes?\//i,
    /views?\//i,
    /handlers?\//i,
    /controllers?\//i,
    /workflow/i,
    /cli\.py$/i,
  ],
  deploy: [/dockerfile/i, /docker-compose/i, /\.env/i, /Makefile$/i, /package\.json$/i, /tauri\.conf/i, /readme/i],
  risks: [/test/i, /spec/i, /auth/i, /webhook/i, /error/i, /middleware/i, /stripe/i, /payment/i],
  evidence: [/.*/],
};

const ASPECT_GOALS: Record<string, string> = {
  product:
    "Who this is really for, what problem it solves in practice, and where README oversells vs what code actually ships.",
  stack:
    "How the chosen stack fits together for this app — not a dependency list. What each layer is responsible for.",
  architecture:
    "How data and control flow between modules — entry point through services to storage and external APIs.",
  "app-use":
    "Trace one real user journey end-to-end: what they click/run, which modules handle it, where state lives. Call out half-built features.",
  deploy:
    "Concrete local run steps from scripts/config, required env vars, and what's missing for a real deploy.",
  risks:
    "What fails in production, what's untested, and which external integrations lack retries or error handling.",
  evidence: "Additional file-backed claims not already on the card.",
};

export function pickSnippetsForAspect(
  aspect: string,
  snippets: SelectedFile[],
  report: IntelligenceReport,
): SelectedFile[] {
  const patterns = ASPECT_PATTERNS[aspect] ?? [/.*/];
  const important = (report.architecture?.importantFiles ?? []).map((f) => f.path);
  const evidencePaths = (report.evidence ?? []).flatMap((e) => e.files);
  const folderPaths = (report.architecture?.folderMap ?? []).map((f) => f.path);

  const scored = snippets.map((s) => {
    let score = 0;
    if (patterns.some((p) => p.test(s.relPath))) score += 3;
    if (isEntryPoint(s.relPath)) score += 8;
    if (isUtilityModule(s.relPath)) score -= 4;
    if (important.some((p) => s.relPath.includes(p) || p.includes(s.relPath))) score += 5;
    if (evidencePaths.some((p) => s.relPath.includes(p) || p.includes(s.relPath))) score += 4;
    if (folderPaths.some((p) => s.relPath.startsWith(p))) score += 2;
    if (/readme/i.test(s.relPath)) score += aspect === "product" || aspect === "deploy" ? 3 : 1;
    return { ...s, score };
  });

  const picked = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  // App-use: always try to include at least one entry point + one data layer file
  if (aspect === "app-use") {
    const entry = scored.filter((s) => isEntryPoint(s.relPath)).sort((a, b) => b.score - a.score);
    const data = scored.filter((s) => /database|db|models?|schema|store/i.test(s.relPath));
    const merged = [...entry.slice(0, 2), ...data.slice(0, 1), ...picked].filter(
      (s, i, arr) => arr.findIndex((x) => x.relPath === s.relPath) === i,
    );
    return merged.slice(0, 6).map(({ relPath, content }) => ({ relPath, content }));
  }

  const top = picked.slice(0, 6);
  if (top.length >= 2) {
    return top.map(({ relPath, content }) => ({ relPath, content }));
  }

  const fallback = [
    snippets.find((s) => isEntryPoint(s.relPath)),
    snippets.find((s) => /readme/i.test(s.relPath)),
    snippets.find((s) => /package\.json$/i.test(s.relPath)),
    ...snippets.filter((s) => !isUtilityModule(s.relPath)).slice(0, 4),
  ].filter(Boolean) as SelectedFile[];

  const seen = new Set<string>();
  return fallback
    .filter((s) => {
      if (seen.has(s.relPath)) return false;
      seen.add(s.relPath);
      return true;
    })
    .slice(0, 5);
}

export function evidenceForAspect(aspect: string, report: IntelligenceReport) {
  const all = report.evidence ?? [];
  if (aspect === "evidence") return all.slice(0, 10);
  const keywords: Record<string, string[]> = {
    stack: ["stack", "framework", "database", "prisma", "react", "rust", "tauri"],
    deploy: ["env", "docker", "script", "run", "deploy", "start"],
    "app-use": ["feature", "route", "user", "workflow", "screen", "agent", "journey"],
    architecture: ["folder", "flow", "architecture", "service", "module"],
    risks: ["risk", "gap", "missing", "undocumented", "debt", "test"],
    product: ["user", "problem", "product", "readme"],
  };
  const keys = keywords[aspect] ?? [];
  if (!keys.length) return all.slice(0, 5);
  return all.filter((e) => keys.some((k) => e.claim.toLowerCase().includes(k))).slice(0, 6);
}

function reportAngles(aspect: string, report: IntelligenceReport) {
  const r = report;
  const base: Record<string, unknown> = {
    readmeVsReality: r.readmeVsReality,
    maturity: r.maturitySignal,
  };

  switch (aspect) {
    case "product":
      return {
        ...base,
        icp: r.businessAnalysis?.likelyICP,
        valueProp: r.businessAnalysis?.valueProposition,
        onboardingQuestions: r.onboardingGuide?.questionsForBuilder?.slice(0, 4),
      };
    case "app-use":
      return {
        ...base,
        completeVsIncomplete: r.features?.completeVsIncomplete,
        userJourneys: r.features?.userJourneys?.slice(0, 4),
        readmeGaps: r.onboardingGuide?.tenMinuteUnderstanding,
      };
    case "architecture":
      return {
        ...base,
        dataFlow: r.architecture?.dataFlow,
        externalServices: r.architecture?.externalServices,
        importantFiles: r.architecture?.importantFiles?.slice(0, 5),
      };
    case "deploy":
      return {
        ...base,
        readFirst: r.onboardingGuide?.readFirst?.slice(0, 5),
        nextSteps: r.onboardingGuide?.nextSteps?.slice(0, 4),
      };
    case "risks":
      return {
        ...base,
        risksAndGaps: r.risksAndGaps?.slice(0, 6),
        techDebt: r.roleViews?.developer?.technicalDebt?.slice(0, 4),
        questionsForBuilder: r.onboardingGuide?.questionsForBuilder?.slice(0, 3),
      };
    case "stack":
      return {
        ...base,
        whyThisStack: r.stackAnalysis?.whyThisStack,
        stackMaturity: r.stackAnalysis?.maturitySignal,
      };
    default:
      return base;
  }
}

export function buildExpandPayload(
  result: AnalyzeResponse,
  aspect: string,
  alreadyShown: string,
) {
  const snippets = result.scan.fileSnippets ?? [];
  const relevant = pickSnippetsForAspect(aspect, snippets, result.report);
  const evidence = evidenceForAspect(aspect, result.report);
  const hints = result.scan.structuredHints;

  // Full content for 1–2 entry points; structural sketches for the rest
  const entryFiles = relevant.filter((f) => isEntryPoint(f.relPath)).slice(0, 2);
  const otherFiles = relevant.filter((f) => !entryFiles.some((e) => e.relPath === f.relPath));

  const sourceFiles = [
    ...entryFiles.map((f) => ({
      path: f.relPath,
      role: "entry-point",
      content: f.content.slice(0, 5_500),
    })),
    ...otherFiles.slice(0, 4).map((f) => ({
      path: f.relPath,
      role: "supporting",
      sketch: sketchSourceFile(f.content, f.relPath),
    })),
  ];

  return {
    aspect,
    expandGoal: ASPECT_GOALS[aspect] ?? "Add practical depth the card does not cover.",
    alreadyOnCard: alreadyShown,
    reportAngles: reportAngles(aspect, result.report),
    instruction:
      "Synthesize a connected briefing — NOT a function-by-function list. Trace flows, name gaps, cite at most 2 paths.",
    sourceFiles,
    evidence,
    structuredHints: {
      routes: hints?.routes?.slice(0, 12),
      envVars: hints?.envVars,
      dependencies: hints?.dependencies?.slice(0, 15),
      agentNodes: hints?.agentNodes,
      prismaModels: hints?.prismaModels,
      packageScripts: hints?.packageScripts,
      readmeVsCodeGaps: hints?.readmeVsCodeGaps,
    },
    indexedPathSample: result.scan.indexedPaths.slice(0, 35),
    archetype: result.report.projectArchetype,
  };
}
