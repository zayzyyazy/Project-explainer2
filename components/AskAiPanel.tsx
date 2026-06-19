"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { AnalyzeResponse } from "@/lib/types";
import type { ClientAiSettings } from "@/lib/client-settings";
import { settingsForRequest } from "@/lib/client-settings";
import { ProseAnswer } from "@/components/ProseAnswer";

export default function AskAiPanel({
  result,
  aiSettings,
}: {
  result: AnalyzeResponse;
  aiSettings: ClientAiSettings;
}) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onAsk = async () => {
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/follow-up", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "ask",
          question: question.trim(),
          result,
          ai: settingsForRequest(aiSettings),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setAnswer(data.answer);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ask-ai-dock">
      <button
        type="button"
        className="ask-ai-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className="ask-ai-dot" />
        {open ? "Close" : "Ask about this repo"}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="ask-ai-panel card"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
          >
            <p className="card-label">Ask anything</p>
            <p className="text-secondary" style={{ fontSize: "0.88rem", margin: "0 0 0.75rem" }}>
              Scoped to {result.report.projectSummary.nameGuess || result.source}
            </p>

            <textarea
              className="ask-ai-input"
              rows={3}
              placeholder="How does auth work? What breaks in prod?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onAsk();
              }}
            />

            <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-primary" disabled={loading || !question.trim()} onClick={onAsk}>
                {loading ? "Thinking…" : "Send"}
              </button>
            </div>

            {error ? <p className="text-danger" style={{ fontSize: "0.85rem", marginTop: "0.75rem" }}>{error}</p> : null}
            {answer ? (
              <div className="deep-dive-panel">
                <ProseAnswer text={answer} />
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function useGoDeeper(
  result: AnalyzeResponse,
  aiSettings: ClientAiSettings,
) {
  const [loadingAspect, setLoadingAspect] = useState<string | null>(null);
  const [deepAnswers, setDeepAnswers] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const goDeeper = async (aspect: string, alreadyShown = "") => {
    if (!result.scan.fileSnippets?.length) {
      setErrors((err) => ({
        ...err,
        [aspect]: "Re-run analysis to enable code-level Expand (older reports lack file snippets).",
      }));
      return;
    }
    setLoadingAspect(aspect);
    setErrors((e) => ({ ...e, [aspect]: "" }));
    try {
      const res = await fetch("/api/follow-up", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "deeper",
          aspect,
          alreadyShown,
          result,
          ai: settingsForRequest(aiSettings),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setDeepAnswers((d) => ({ ...d, [aspect]: data.answer }));
    } catch (e) {
      setErrors((err) => ({
        ...err,
        [aspect]: e instanceof Error ? e.message : String(e),
      }));
    } finally {
      setLoadingAspect(null);
    }
  };

  return { loadingAspect, deepAnswers, errors, goDeeper };
}

const ASPECT_LABELS: Record<string, string> = {
  product: "What it is",
  stack: "Tech stack",
  architecture: "How it's built",
  "app-use": "App use",
  deploy: "Run & deploy",
  risks: "Risks",
  evidence: "Sources",
};

export function DeepDiveBlock({
  aspect,
  answer,
  loading,
  error,
}: {
  aspect: string;
  answer?: string;
  loading: boolean;
  error?: string;
}) {
  if (!loading && !answer && !error) return null;
  return (
    <div className="deep-dive-panel">
      {loading ? (
        <p className="text-secondary" style={{ margin: 0, fontSize: "0.9rem" }}>
          <span className="pulse-dot" /> Pulling more detail…
        </p>
      ) : null}
      {error ? <p className="text-danger" style={{ fontSize: "0.85rem", margin: 0 }}>{error}</p> : null}
      {answer ? (
        <>
          <p className="deep-dive-label">{ASPECT_LABELS[aspect] ?? aspect} — expanded</p>
          <ProseAnswer text={answer} />
        </>
      ) : null}
    </div>
  );
}
