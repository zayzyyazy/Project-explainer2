export type ProjectArchetype =
  | "Web SaaS"
  | "API / Service"
  | "AI Agent / Assistant"
  | "Multi-Agent Workflow"
  | "Automation / Integration"
  | "Internal Tool"
  | "Desktop / Local App"
  | "MCP / Tool Server"
  | "Data / Analytics"
  | "Monorepo / Platform"
  | "Unknown";

export interface FileIndexEntry {
  relPath: string;
  extension: string;
  size: number;
}

export interface SelectedFile {
  relPath: string;
  content: string;
}

export interface ScanResult {
  detectedStack: string[];
  fileIndex: FileIndexEntry[];
  indexTruncated: boolean;
  selectedFiles: SelectedFile[];
  readmePresent: boolean;
  scanNotes: string;
  structuredHints: import("./extractors").StructuredHints;
}

export interface ArchetypeResult {
  archetype: ProjectArchetype;
  confidence: "high" | "medium" | "low";
  signals: string[];
  analysisHints: string[];
}

export interface EvidenceItem {
  claim: string;
  files: string[];
  confidence: "high" | "medium" | "low";
}

export interface RoleViewPM {
  problem: string;
  users: string;
  workflows: string[];
  featureLogic: string;
  risks: string[];
  roadmapQuestions: string[];
}

export interface RoleViewDev {
  stack: string[];
  architecture: string;
  keyFiles: string[];
  setupAssumptions: string;
  technicalDebt: string[];
  startHere: string[];
}

export interface RoleViewDesigner {
  likelyScreens: string[];
  uxStructure: string;
  userJourney: string;
  missingStates: string[];
  interactionRisks: string[];
}

export interface RoleViewFounder {
  icp: string;
  valueProposition: string;
  category: string;
  monetization: string;
  differentiation: string;
  strategicRisks: string[];
}

export interface IntelligenceReport {
  projectArchetype: ProjectArchetype;
  maturitySignal: string;
  confidenceSummary: string;
  readmeVsReality?: string;
  projectSummary: {
    nameGuess: string;
    plainEnglishSummary: string;
    targetUsers: string[];
    problemSolved: string;
    mainWorkflow: string;
  };
  stackAnalysis: {
    frontend: string[];
    backend: string[];
    database: string[];
    auth: string[];
    aiServices: string[];
    otherTools: string[];
    whyThisStack: string;
    maturitySignal: string;
  };
  architecture: {
    folderMap: { path: string; purpose: string }[];
    importantFiles: { path: string; why: string }[];
    dataFlow: string;
    externalServices: string[];
  };
  features: {
    coreFeatures: string[];
    userJourneys: string[];
    completeVsIncomplete: string;
  };
  businessAnalysis: {
    likelyICP: string;
    valueProposition: string;
    category: string;
    businessModel: string;
    differentiation: string;
    risks: string[];
  };
  risksAndGaps: string[];
  onboardingGuide: {
    readFirst: string[];
    tenMinuteUnderstanding: string;
    questionsForBuilder: string[];
    nextSteps: string[];
  };
  roleViews: {
    productManager: RoleViewPM;
    developer: RoleViewDev;
    designer: RoleViewDesigner;
    founder: RoleViewFounder;
  };
  evidence: EvidenceItem[];
}

export interface AnalyzeResponse {
  ok: true;
  source: string;
  scan: {
    filesIndexed: number;
    filesRead: number;
    stack: string[];
    scanNotes: string;
    indexedPaths: string[];
    structuredHints: import("./extractors").StructuredHints;
    /** File contents from scan — used for Expand / Ask AI grounding */
    fileSnippets: SelectedFile[];
  };
  archetype: ArchetypeResult;
  report: IntelligenceReport;
  rawModelJson?: string;
}

export interface SampleMeta {
  id: string;
  label: string;
  description: string;
  expectedArchetype: ProjectArchetype;
}
