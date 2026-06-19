import { resolveAiConfig, type AiConfig } from "./ai-config";
import { buildExpandPayload } from "./expand-context";
import type { AnalyzeResponse } from "./types";

const FOLLOW_UP_SYSTEM = `You brief someone who inherited a codebase. They already read the summary card.

EXPAND MODE — your job is synthesis, not documentation:
- Explain how things CONNECT: entry point → logic → storage/external calls.
- Say what's wired vs half-built vs missing (use reportAngles and readmeVsCodeGaps).
- Call out where README oversells what code actually does.

BANNED:
- Function-by-function catalogs ("X does Y, Z does W, A does B…")
- Generic dev advice ("grep for", "explore the directory", "check the tests")
- Repeating or paraphrasing alreadyOnCard
- Mentioning files not listed in sourceFiles
- Markdown, bullets, backticks, headers

FORMAT:
- 2 short paragraphs, plain prose, 140–200 words total.
- Paragraph 1: one concrete user/system flow traced through real code.
- Paragraph 2: gaps, risks, or README-vs-reality mismatches — what to verify before trusting it.
- Weave in at most 2 file paths naturally in sentences.`;

const ASK_SYSTEM = `You answer questions about an inherited codebase using only provided source files and evidence.

- Plain text. No markdown.
- Be specific: name files and what they do in context.
- If uncertain, say what file would confirm it — do not invent.
- Under 220 words unless the question needs more detail.`;

export type FollowUpMode = "deeper" | "ask";

export interface FollowUpInput {
  mode: FollowUpMode;
  aspect?: string;
  question?: string;
  alreadyShown?: string;
  result: AnalyzeResponse;
}

function buildUserMessage(input: FollowUpInput): string {
  if (input.mode === "deeper" && input.aspect) {
    const payload = buildExpandPayload(
      input.result,
      input.aspect,
      input.alreadyShown ?? "",
    );
    return `Expand section "${input.aspect}".

${JSON.stringify(payload, null, 2)}`;
  }

  const snippets = (input.result.scan.fileSnippets ?? []).slice(0, 8);
  return `User question: ${input.question ?? ""}

Project: ${input.result.report.projectSummary.nameGuess}
Archetype: ${input.result.report.projectArchetype}
README vs reality: ${input.result.report.readmeVsReality ?? "unknown"}

SOURCE FILES:
${snippets.map((f) => `--- ${f.relPath} ---\n${f.content.slice(0, 5000)}`).join("\n\n")}

EVIDENCE:
${JSON.stringify((input.result.report.evidence ?? []).slice(0, 8), null, 2)}`;
}

async function callAnthropicFollowUp(
  userMessage: string,
  config: AiConfig,
  system: string,
): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 1024,
      temperature: 0.35,
      system,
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

async function callOpenAIFollowUp(
  userMessage: string,
  config: AiConfig,
  system: string,
): Promise<string> {
  const base = (config.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 1024,
      temperature: 0.35,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userMessage },
      ],
    }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`${config.provider} ${res.status}: ${body.slice(0, 400)}`);
  const json = JSON.parse(body);
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Unexpected OpenAI-compatible response shape");
  return text;
}

export async function callFollowUp(
  input: FollowUpInput,
  configOverride?: Partial<AiConfig>,
): Promise<string> {
  const config = resolveAiConfig(configOverride);
  const userMessage = buildUserMessage(input);
  const system = input.mode === "deeper" ? FOLLOW_UP_SYSTEM : ASK_SYSTEM;
  return config.provider === "anthropic"
    ? callAnthropicFollowUp(userMessage, config, system)
    : callOpenAIFollowUp(userMessage, config, system);
}
