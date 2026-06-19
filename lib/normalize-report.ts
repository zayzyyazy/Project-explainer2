import type { IntelligenceReport } from "./types";

const EMPTY_AUTH = new Set(["none", "n/a", "na", "null", "undefined", ""]);

/** Coerce LLM output to string[] — models often return "None" instead of []. */
export function asStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v).trim()).filter((s) => s && !EMPTY_AUTH.has(s.toLowerCase()));
  }
  if (val == null) return [];
  const s = String(val).trim();
  if (!s || EMPTY_AUTH.has(s.toLowerCase())) return [];
  return [s];
}

export function normalizeIntelligenceReport(raw: IntelligenceReport): IntelligenceReport {
  const r = raw;
  return {
    ...r,
    risksAndGaps: asStringArray(r.risksAndGaps),
    projectSummary: {
      ...r.projectSummary,
      targetUsers: asStringArray(r.projectSummary?.targetUsers),
    },
    stackAnalysis: {
      ...r.stackAnalysis,
      frontend: asStringArray(r.stackAnalysis?.frontend),
      backend: asStringArray(r.stackAnalysis?.backend),
      database: asStringArray(r.stackAnalysis?.database),
      auth: asStringArray(r.stackAnalysis?.auth),
      aiServices: asStringArray(r.stackAnalysis?.aiServices),
      otherTools: asStringArray(r.stackAnalysis?.otherTools),
      whyThisStack: String(r.stackAnalysis?.whyThisStack ?? ""),
      maturitySignal: String(r.stackAnalysis?.maturitySignal ?? ""),
    },
    architecture: {
      ...r.architecture,
      externalServices: asStringArray(r.architecture?.externalServices),
      folderMap: Array.isArray(r.architecture?.folderMap) ? r.architecture.folderMap : [],
      importantFiles: Array.isArray(r.architecture?.importantFiles) ? r.architecture.importantFiles : [],
      dataFlow: String(r.architecture?.dataFlow ?? ""),
    },
    features: {
      ...r.features,
      coreFeatures: asStringArray(r.features?.coreFeatures),
      userJourneys: asStringArray(r.features?.userJourneys),
      completeVsIncomplete: String(r.features?.completeVsIncomplete ?? ""),
    },
    businessAnalysis: {
      ...r.businessAnalysis,
      risks: asStringArray(r.businessAnalysis?.risks),
    },
    onboardingGuide: {
      ...r.onboardingGuide,
      readFirst: asStringArray(r.onboardingGuide?.readFirst),
      questionsForBuilder: asStringArray(r.onboardingGuide?.questionsForBuilder),
      nextSteps: asStringArray(r.onboardingGuide?.nextSteps),
      tenMinuteUnderstanding: String(r.onboardingGuide?.tenMinuteUnderstanding ?? ""),
    },
    roleViews: r.roleViews
      ? {
          productManager: {
            ...r.roleViews.productManager,
            workflows: asStringArray(r.roleViews.productManager?.workflows),
            risks: asStringArray(r.roleViews.productManager?.risks),
            roadmapQuestions: asStringArray(r.roleViews.productManager?.roadmapQuestions),
          },
          developer: {
            ...r.roleViews.developer,
            stack: asStringArray(r.roleViews.developer?.stack),
            keyFiles: asStringArray(r.roleViews.developer?.keyFiles),
            technicalDebt: asStringArray(r.roleViews.developer?.technicalDebt),
            startHere: asStringArray(r.roleViews.developer?.startHere),
          },
          designer: {
            ...r.roleViews.designer,
            likelyScreens: asStringArray(r.roleViews.designer?.likelyScreens),
            missingStates: asStringArray(r.roleViews.designer?.missingStates),
            interactionRisks: asStringArray(r.roleViews.designer?.interactionRisks),
          },
          founder: {
            ...r.roleViews.founder,
            strategicRisks: asStringArray(r.roleViews.founder?.strategicRisks),
          },
        }
      : r.roleViews,
    evidence: Array.isArray(r.evidence) ? r.evidence : [],
  };
}
