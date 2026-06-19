"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { AnalyzeResponse } from "@/lib/types";
import { normalizeIntelligenceReport } from "@/lib/normalize-report";
import type { ClientAiSettings } from "@/lib/client-settings";
import { visualForArchetype } from "@/lib/project-store";
import AskAiPanel, { DeepDiveBlock, useGoDeeper } from "@/components/AskAiPanel";

function SectionCard({
  label,
  title,
  children,
  className = "",
  delay = 0,
  aspect,
  expandContext,
  onGoDeeper,
  deeperLoading,
  deeperAnswer,
  deeperError,
}: {
  label?: string;
  title?: string;
  children: React.ReactNode;
  className?: string;
  delay?: number;
  aspect?: string;
  expandContext?: string;
  onGoDeeper?: (aspect: string, alreadyShown: string) => void;
  deeperLoading?: boolean;
  deeperAnswer?: string;
  deeperError?: string;
}) {
  return (
    <motion.section
      className={`card ${className}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
        <div style={{ flex: 1 }}>
          {label ? <p className="card-label">{label}</p> : null}
          {title ? <h3 className="card-title">{title}</h3> : null}
        </div>
        {aspect && onGoDeeper ? (
          <button
            type="button"
            className="btn-go-deeper"
            disabled={deeperLoading}
            onClick={() => onGoDeeper(aspect, expandContext ?? "")}
          >
            {deeperLoading ? "…" : "Expand"}
          </button>
        ) : null}
      </div>
      {children}
      {aspect ? (
        <DeepDiveBlock
          aspect={aspect}
          loading={!!deeperLoading}
          answer={deeperAnswer}
          error={deeperError}
        />
      ) : null}
    </motion.section>
  );
}

function ChipList({ items }: { items: string[] }) {
  if (!Array.isArray(items) || !items.length) return <span className="muted">—</span>;
  return (
    <div className="chip-row">
      {items.map((item) => (
        <span key={item} className="chip">{item}</span>
      ))}
    </div>
  );
}

function ReadinessRow({ result }: { result: AnalyzeResponse }) {
  const r = result.scan.structuredHints?.runReadiness;
  if (!r) return null;
  const items = [
    { ok: r.hasReadme, label: "README" },
    { ok: r.hasEnvExample, label: ".env example" },
    { ok: r.hasTests, label: "Tests" },
    { ok: r.hasDockerfile, label: "Docker" },
    { ok: r.hasCiConfig, label: "CI" },
    { ok: r.hasLockfile, label: "Lockfile" },
  ];
  return (
    <div className="chip-row" style={{ marginBottom: "0.75rem" }}>
      {items.map(({ ok, label }) => (
        <span key={label} className={`badge ${ok ? "badge-high" : "badge-low"}`}>
          {ok ? "✓" : "○"} {label}
        </span>
      ))}
    </div>
  );
}

export default function ReportView({
  result,
  elapsed,
  aiSettings,
  onBack,
  onNewProject,
}: {
  result: AnalyzeResponse;
  elapsed: number | null;
  aiSettings: ClientAiSettings;
  onBack: () => void;
  onNewProject: () => void;
}) {
  const [showEvidence, setShowEvidence] = useState(false);
  const { loadingAspect, deepAnswers, errors, goDeeper } = useGoDeeper(result, aiSettings);
  const r = normalizeIntelligenceReport(result.report);
  const hints = result.scan.structuredHints;
  const vis = visualForArchetype(r.projectArchetype);
  const confClass =
    result.archetype.confidence === "high"
      ? "badge-high"
      : result.archetype.confidence === "medium"
        ? "badge-medium"
        : "badge-low";

  const deeper = (aspect: string, alreadyShown: string) => ({
    expandContext: alreadyShown,
    onGoDeeper: goDeeper,
    deeperLoading: loadingAspect === aspect,
    deeperAnswer: deepAnswers[aspect],
    deeperError: errors[aspect],
  });

  const scripts = hints?.packageScripts ?? {};
  const envVars = hints?.envVars ?? [];
  const routes = hints?.routes ?? [];
  const startHere = r.roleViews?.developer?.startHere ?? [];
  const techDebt = r.roleViews?.developer?.technicalDebt ?? [];

  return (
    <div className="container" style={{ padding: "1.5rem 0 5rem" }}>
      <header style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", alignItems: "flex-start" }}>
          <div>
            <button type="button" className="btn btn-ghost" onClick={onBack} style={{ paddingLeft: 0, marginBottom: "0.5rem" }}>
              ← Desk
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <span style={{ fontSize: "1.75rem" }}>{vis.icon}</span>
              <h1 className="display report-title" style={{ fontSize: "1.65rem", margin: 0 }}>
                {r.projectSummary.nameGuess || result.source}
              </h1>
            </div>
            <p style={{ margin: "0.5rem 0 0", maxWidth: 720, fontSize: "1.05rem" }}>
              {r.projectSummary.plainEnglishSummary}
            </p>
            <p className="muted" style={{ margin: "0.5rem 0 0", fontSize: "0.85rem" }}>
              {r.confidenceSummary}
            </p>
          </div>
          <button type="button" className="btn" onClick={onNewProject}>
            New investigation
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1rem", alignItems: "center" }}>
          <span className={`badge ${confClass}`}>{r.projectArchetype}</span>
          <span className="badge">{r.maturitySignal}</span>
          <span className="muted" style={{ fontSize: "0.85rem" }}>
            {result.scan.filesRead} files · {elapsed ? `${(elapsed / 1000).toFixed(1)}s` : ""}
          </span>
        </div>
      </header>

      <div className="grid grid-report" style={{ gap: "1rem" }}>
        <SectionCard label="What it is" title={r.projectSummary.nameGuess} className="span-12" delay={0.05} aspect="product" {...deeper("product", [r.projectSummary.problemSolved, r.projectSummary.mainWorkflow, ...r.projectSummary.targetUsers].join(". "))}>
          <p className="muted" style={{ margin: "0 0 0.5rem" }}>{r.projectSummary.problemSolved}</p>
          <p style={{ margin: "0 0 0.75rem", fontSize: "0.92rem" }}>{r.projectSummary.mainWorkflow}</p>
          <p className="card-label">Who it's for</p>
          <ChipList items={r.projectSummary.targetUsers} />
        </SectionCard>

        <SectionCard label="Tech stack" title="What's under the hood" className="span-6" delay={0.1} aspect="stack" {...deeper("stack", [...r.stackAnalysis.frontend, ...r.stackAnalysis.backend, ...r.stackAnalysis.database, r.stackAnalysis.whyThisStack].join(". "))}>
          <p className="card-label" style={{ marginTop: "0.25rem" }}>Frontend</p>
          <ChipList items={r.stackAnalysis.frontend} />
          <p className="card-label" style={{ marginTop: "0.75rem" }}>Backend</p>
          <ChipList items={r.stackAnalysis.backend} />
          <p className="card-label" style={{ marginTop: "0.75rem" }}>Database</p>
          <ChipList items={r.stackAnalysis.database} />
          <p className="card-label" style={{ marginTop: "0.75rem" }}>Auth</p>
          <ChipList items={r.stackAnalysis.auth} />
          <p className="card-label" style={{ marginTop: "0.75rem" }}>AI & integrations</p>
          <ChipList items={[...r.stackAnalysis.aiServices, ...r.stackAnalysis.otherTools]} />
          <p className="muted" style={{ marginTop: "0.75rem", fontSize: "0.88rem" }}>{r.stackAnalysis.whyThisStack}</p>
        </SectionCard>

        <SectionCard label="How it's built" title="Structure & data flow" className="span-6" delay={0.15} aspect="architecture" {...deeper("architecture", [r.architecture.dataFlow, ...r.architecture.folderMap.map((f) => `${f.path}: ${f.purpose}`)].join(". "))}>
          <p style={{ margin: "0 0 0.75rem" }}>{r.architecture.dataFlow}</p>
          {r.architecture.externalServices.length > 0 && (
            <>
              <p className="card-label">External services</p>
              <ChipList items={r.architecture.externalServices} />
            </>
          )}
          <p className="card-label" style={{ marginTop: "0.75rem" }}>Key folders</p>
          <ul className="clean">
            {r.architecture.folderMap.slice(0, 6).map((f) => (
              <li key={f.path}>
                <code className="mono">{f.path}</code>
                <span className="muted"> — {f.purpose}</span>
              </li>
            ))}
          </ul>
          {routes.length > 0 && (
            <>
              <p className="card-label" style={{ marginTop: "0.75rem" }}>Routes / endpoints</p>
              <ul className="clean">
                {routes.slice(0, 8).map((route) => (
                  <li key={route}><code className="mono">{route}</code></li>
                ))}
              </ul>
            </>
          )}
        </SectionCard>

        <SectionCard label="App use" title="What it actually does" className="span-6" delay={0.2} aspect="app-use" {...deeper("app-use", [...r.features.coreFeatures, ...r.features.userJourneys, r.features.completeVsIncomplete].join(". "))}>
          <ul className="clean">
            {r.features.coreFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {r.features.userJourneys.length > 0 && (
            <>
              <p className="card-label" style={{ marginTop: "0.75rem" }}>User flows</p>
              <ul className="clean">
                {r.features.userJourneys.map((j) => (
                  <li key={j}>{j}</li>
                ))}
              </ul>
            </>
          )}
          <p className="muted" style={{ marginTop: "0.75rem", fontSize: "0.85rem" }}>{r.features.completeVsIncomplete}</p>
        </SectionCard>

        <SectionCard label="Run & deploy" title="Get it running" className="span-6" delay={0.25} aspect="deploy" {...deeper("deploy", [Object.entries(scripts).map(([k, v]) => `${k}: ${v}`).join(", "), envVars.join(", "), ...startHere, r.onboardingGuide.tenMinuteUnderstanding].join(". "))}>
          <ReadinessRow result={result} />
          {Object.keys(scripts).length > 0 && (
            <>
              <p className="card-label">npm scripts</p>
              <ul className="clean">
                {Object.entries(scripts).slice(0, 8).map(([name, cmd]) => (
                  <li key={name}>
                    <code className="mono">{name}</code>
                    <span className="muted"> — {cmd}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {envVars.length > 0 && (
            <>
              <p className="card-label" style={{ marginTop: "0.75rem" }}>Env vars</p>
              <ChipList items={envVars.slice(0, 12)} />
            </>
          )}
          {startHere.length > 0 && (
            <>
              <p className="card-label" style={{ marginTop: "0.75rem" }}>Start here</p>
              <ul className="clean">
                {startHere.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </>
          )}
          {r.onboardingGuide.readFirst.length > 0 && (
            <>
              <p className="card-label" style={{ marginTop: "0.75rem" }}>Read first</p>
              <ul className="clean">
                {r.onboardingGuide.readFirst.map((x) => (
                  <li key={x}><code className="mono">{x}</code></li>
                ))}
              </ul>
            </>
          )}
          <p style={{ marginTop: "0.75rem", fontSize: "0.9rem" }}>{r.onboardingGuide.tenMinuteUnderstanding}</p>
        </SectionCard>

        <SectionCard label="Watch out" title="Risks & gaps" className="span-12 card-accent-danger" delay={0.3} aspect="risks" {...deeper("risks", [...r.risksAndGaps, ...techDebt, ...r.onboardingGuide.questionsForBuilder].join(". "))}>
          <ul className="clean">
            {r.risksAndGaps.map((x) => <li key={x}>{x}</li>)}
          </ul>
          {techDebt.length > 0 && (
            <>
              <p className="card-label" style={{ marginTop: "1rem" }}>Tech debt signals</p>
              <ul className="clean">
                {techDebt.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </>
          )}
          {r.onboardingGuide.questionsForBuilder.length > 0 && (
            <>
              <p className="card-label" style={{ marginTop: "1rem" }}>Ask whoever built this</p>
              <ul className="clean">
                {r.onboardingGuide.questionsForBuilder.map((q) => <li key={q}>{q}</li>)}
              </ul>
            </>
          )}
        </SectionCard>

        <SectionCard label="Sources" className="span-12" delay={0.35}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: 0, marginBottom: showEvidence ? "0.75rem" : 0 }}
            onClick={() => setShowEvidence((v) => !v)}
          >
            {showEvidence ? "Hide" : "Show"} file-backed claims ({r.evidence?.length ?? 0})
          </button>
          {showEvidence && (
            <>
              {(r.evidence ?? []).slice(0, 10).map((e, i) => (
                <div key={i} className="evidence-item">
                  <span className={`badge ${e.confidence === "high" ? "badge-high" : e.confidence === "medium" ? "badge-medium" : "badge-low"}`}>
                    {e.confidence}
                  </span>{" "}
                  {e.claim}
                  <div className="muted mono" style={{ marginTop: 4, fontSize: "0.78rem" }}>{e.files.join(", ")}</div>
                </div>
              ))}
              <p className="muted mono" style={{ marginTop: "0.75rem", fontSize: "0.78rem" }}>{result.scan.scanNotes}</p>
            </>
          )}
        </SectionCard>
      </div>

      <AskAiPanel result={result} aiSettings={aiSettings} />
    </div>
  );
}
