import type { AnalyzeResponse } from "./types";
import { normalizeIntelligenceReport } from "./normalize-report";

export type AppScreen = "welcome" | "workspace" | "analyzing" | "report";

export interface SavedProject {
  id: string;
  label: string;
  source: string;
  archetype: string;
  summary: string;
  analyzedAt: string;
  result: AnalyzeResponse;
}

const STORAGE_KEY = "pe-saved-projects";

export function loadSavedProjects(): SavedProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const projects = raw ? (JSON.parse(raw) as SavedProject[]) : [];
    return projects.map((p) => ({
      ...p,
      result: {
        ...p.result,
        report: normalizeIntelligenceReport(p.result.report),
      },
    }));
  } catch {
    return [];
  }
}

export function saveProject(entry: SavedProject): SavedProject[] {
  const existing = loadSavedProjects().filter((p) => p.id !== entry.id);
  const next = [entry, ...existing].slice(0, 12);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export const ARCHETYPE_VISUAL: Record<string, { icon: string; hue: string }> = {
  "Multi-Agent Workflow": { icon: "◎", hue: "violet" },
  "Web SaaS": { icon: "◈", hue: "cyan" },
  "Automation / Integration": { icon: "⬡", hue: "amber" },
  "API / Service": { icon: "▣", hue: "teal" },
  "AI Agent / Assistant": { icon: "◉", hue: "violet" },
  "Desktop / Local App": { icon: "▤", hue: "slate" },
  Unknown: { icon: "?", hue: "slate" },
};

export function visualForArchetype(name: string) {
  for (const [key, val] of Object.entries(ARCHETYPE_VISUAL)) {
    if (name.toLowerCase().includes(key.toLowerCase().split(" ")[0])) return val;
  }
  return ARCHETYPE_VISUAL[name] ?? ARCHETYPE_VISUAL.Unknown;
}
