import { resolveAiConfig, type AiConfig } from "./ai-config";
import { buildAnalysisUserMessage, parseReportJson, SYSTEM_PROMPT } from "./prompt";
import { normalizeIntelligenceReport } from "./normalize-report";
import type { ArchetypeResult, IntelligenceReport } from "./types";

export async function callLlm(
  userPayload: string,
  archetype: ArchetypeResult,
  configOverride?: Partial<AiConfig>,
): Promise<{ report: IntelligenceReport; raw: string }> {
  const config = resolveAiConfig(configOverride);
  const userMessage = buildAnalysisUserMessage(userPayload, archetype);

  const raw =
    config.provider === "anthropic"
      ? await callAnthropic(userMessage, config)
      : await callOpenAICompatible(userMessage, config);

  const parsed = normalizeIntelligenceReport(parseReportJson(raw) as IntelligenceReport);
  return { report: parsed, raw };
}

async function callAnthropic(userMessage: string, config: AiConfig): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 16384,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    }),
  });

  const body = await res.text();
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${body.slice(0, 400)}`);

  const json = JSON.parse(body);
  const text = json?.content?.[0]?.text;
  if (!text) throw new Error("Unexpected Anthropic response shape");
  return text;
}

/** OpenAI-compatible: AI/ML API, OpenAI direct, or any custom base URL. */
async function callOpenAICompatible(userMessage: string, config: AiConfig): Promise<string> {
  const base = (config.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const url = `${base}/chat/completions`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 16384,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Return ONLY valid JSON.\n\n${userMessage}` },
      ],
    }),
  });

  const body = await res.text();
  if (!res.ok) {
    throw new Error(`${config.provider} ${res.status} @ ${base}: ${body.slice(0, 400)}`);
  }

  const json = JSON.parse(body);
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Unexpected OpenAI-compatible response shape");
  return text;
}
