"use client";

import { motion } from "framer-motion";

const STEPS = [
  { id: "scan", label: "Scanning repository", detail: "README, manifests, source tree" },
  { id: "extract", label: "Extracting structure", detail: "Routes, deps, env vars, agents" },
  { id: "classify", label: "Classifying archetype", detail: "SaaS, API, agents, automation…" },
  { id: "analyze", label: "Running intelligence pass", detail: "LLM synthesis with evidence" },
];

export default function InvestigationProgress({
  projectName,
  activeStep = 2,
}: {
  projectName: string;
  activeStep?: number;
}) {
  return (
    <div className="container" style={{ padding: "4rem 0", minHeight: "70vh", display: "flex", alignItems: "center" }}>
      <motion.div
        style={{ width: "100%", maxWidth: 520, margin: "0 auto" }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="card-label" style={{ textAlign: "center", color: "var(--cyan)" }}>
          Investigation in progress
        </p>
        <h2 className="display" style={{ textAlign: "center", fontSize: "1.5rem", margin: "0 0 0.5rem" }}>
          {projectName}
        </h2>
        <p className="muted" style={{ textAlign: "center", marginBottom: "2rem" }}>
          Building your inheritance desk report…
        </p>

        <div className="progress-steps">
          {STEPS.map((step, i) => {
            const done = i < activeStep;
            const active = i === activeStep;
            return (
              <motion.div
                key={step.id}
                className={`progress-step ${done ? "done" : ""} ${active ? "active" : ""}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="step-dot" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>{step.label}</div>
                  <div className="muted" style={{ fontSize: "0.82rem" }}>{step.detail}</div>
                </div>
                {active && (
                  <motion.span
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                    style={{ color: "var(--cyan)", fontSize: "0.8rem", fontFamily: "var(--font-mono)" }}
                  >
                    …
                  </motion.span>
                )}
                {done && <span style={{ color: "var(--cyan)" }}>✓</span>}
              </motion.div>
            );
          })}
        </div>

        <motion.div
          style={{
            marginTop: "2rem",
            height: 3,
            borderRadius: 3,
            background: "rgba(255,255,255,0.06)",
            overflow: "hidden",
          }}
        >
          <motion.div
            style={{
              height: "100%",
              background: "linear-gradient(90deg, var(--cyan), var(--accent))",
              borderRadius: 3,
            }}
            initial={{ width: "8%" }}
            animate={{ width: `${Math.min(95, 15 + activeStep * 22)}%` }}
            transition={{ duration: 0.6 }}
          />
        </motion.div>
      </motion.div>
    </div>
  );
}
