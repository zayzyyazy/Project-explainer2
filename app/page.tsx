"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AppHeader from "@/components/AppHeader";
import WelcomeScreen from "@/components/WelcomeScreen";
import WorkspaceView from "@/components/WorkspaceView";
import InvestigationProgress from "@/components/InvestigationProgress";
import ReportView from "@/components/ReportView";
import {
  loadClientSettings,
  settingsForRequest,
  type ClientAiSettings,
} from "@/lib/client-settings";
import {
  loadSavedProjects,
  saveProject,
  type AppScreen,
  type SavedProject,
} from "@/lib/project-store";
import { buildFolderFormData } from "@/lib/folder-upload";
import type { AnalyzeResponse, SampleMeta } from "@/lib/types";

export default function Home() {
  const [screen, setScreen] = useState<AppScreen>("welcome");
  const [samples, setSamples] = useState<SampleMeta[]>([]);
  const [saved, setSaved] = useState<SavedProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [activeProject, setActiveProject] = useState("");
  const [progressStep, setProgressStep] = useState(0);
  const [aiSettings, setAiSettings] = useState<ClientAiSettings>(() => loadClientSettings());

  useEffect(() => {
    fetch("/api/analyze")
      .then((r) => r.json())
      .then((d) => setSamples(d.samples ?? []))
      .catch(() => {});
    setSaved(loadSavedProjects());
  }, []);

  useEffect(() => {
    if (!loading) return;
    setProgressStep(0);
    const timers = [
      setTimeout(() => setProgressStep(1), 1200),
      setTimeout(() => setProgressStep(2), 3500),
      setTimeout(() => setProgressStep(3), 6000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [loading]);

  const runAnalyze = useCallback(
    async (body: FormData | Record<string, unknown>, label: string) => {
      setLoading(true);
      setError(null);
      setResult(null);
      setActiveProject(label);
      setScreen("analyzing");
      const t0 = Date.now();
      try {
        const isForm = body instanceof FormData;
        if (isForm) {
          const ai = settingsForRequest(aiSettings);
          body.append("aiProvider", ai.provider);
          if (ai.apiKey) body.append("apiKey", ai.apiKey);
          body.append("model", ai.model);
          if (ai.baseUrl) body.append("baseUrl", ai.baseUrl);
        } else {
          (body as Record<string, unknown>).ai = settingsForRequest(aiSettings);
        }
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: isForm ? undefined : { "content-type": "application/json" },
          body: isForm ? body : JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok || data.ok === false) {
          throw new Error(data.error ?? `HTTP ${res.status}`);
        }
        const analysis = data as AnalyzeResponse;
        setResult(analysis);
        setElapsed(Date.now() - t0);
        const entry: SavedProject = {
          id: `${analysis.source}-${Date.now()}`,
          label: analysis.report.projectSummary.nameGuess || label,
          source: analysis.source,
          archetype: analysis.report.projectArchetype,
          summary: analysis.report.projectSummary.plainEnglishSummary,
          analyzedAt: new Date().toISOString(),
          result: analysis,
        };
        setSaved(saveProject(entry));
        setScreen("report");
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        setScreen("workspace");
      } finally {
        setLoading(false);
      }
    },
    [aiSettings],
  );

  const onSample = (sampleId: string) => {
    const sample = samples.find((s) => s.id === sampleId);
    runAnalyze({ sampleId }, sample?.label ?? sampleId);
  };

  const onUploadZip = (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    runAnalyze(fd, file.name.replace(/\.zip$/i, ""));
  };

  const onUploadFolder = (files: FileList | File[]) => {
    const built = buildFolderFormData(files);
    if ("error" in built) {
      setError(built.error);
      return;
    }
    runAnalyze(built.formData, built.label);
  };

  const onOpenSaved = (p: SavedProject) => {
    setResult(p.result);
    setElapsed(null);
    setActiveProject(p.label);
    setScreen("report");
  };

  return (
    <>
      <AppHeader
        onSettingsChange={setAiSettings}
        minimal={screen === "welcome"}
      />

      <AnimatePresence mode="wait">
        {screen === "welcome" && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
          >
            <WelcomeScreen onEnter={() => setScreen("workspace")} />
          </motion.div>
        )}

        {screen === "workspace" && (
          <motion.div
            key="workspace"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            {error && (
              <div className="container" style={{ paddingTop: "1rem" }}>
                <div className="card card-accent-danger">
                  <strong>Analysis failed</strong>
                  <p className="muted" style={{ margin: "0.5rem 0 0" }}>{error}</p>
                </div>
              </div>
            )}
            <WorkspaceView
              samples={samples}
              saved={saved}
              loading={loading}
              onSample={onSample}
              onUploadZip={onUploadZip}
              onUploadFolder={onUploadFolder}
              onOpenSaved={onOpenSaved}
              onBack={() => setScreen("welcome")}
            />
          </motion.div>
        )}

        {screen === "analyzing" && loading && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <InvestigationProgress projectName={activeProject} activeStep={progressStep} />
          </motion.div>
        )}

        {screen === "report" && result && (
          <motion.div
            key="report"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <ReportView
              result={result}
              elapsed={elapsed}
              aiSettings={aiSettings}
              onBack={() => setScreen("workspace")}
              onNewProject={() => {
                setResult(null);
                setScreen("workspace");
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
