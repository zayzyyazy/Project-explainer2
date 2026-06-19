export type AiProvider = "aimlapi" | "anthropic" | "openai";

export const AIMLAPI_DEFAULT_BASE_URL = "https://api.aimlapi.com/v1";

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
  /** OpenAI-compatible base URL (AI/ML API and custom gateways). */
  baseUrl?: string;
}

export interface AiConfigInput {
  provider?: string;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

const DEFAULT_MODELS: Record<AiProvider, string> = {
  aimlapi: "gpt-4o-mini",
  anthropic: "claude-sonnet-4-6",
  openai: "gpt-4o-mini",
};

export function normalizeProvider(raw?: string): AiProvider {
  const p = raw?.toLowerCase() ?? "";
  if (p === "openai") return "openai";
  if (p === "anthropic") return "anthropic";
  if (p === "aimlapi" || p === "ai/ml api" || p === "aiml") return "aimlapi";
  return "aimlapi";
}

export function defaultBaseUrl(provider: AiProvider): string | undefined {
  if (provider === "aimlapi") return AIMLAPI_DEFAULT_BASE_URL;
  if (provider === "openai") return "https://api.openai.com/v1";
  return undefined;
}

export function defaultModel(provider: AiProvider): string {
  return DEFAULT_MODELS[provider];
}

/** Client/UI settings → request payload (key may be empty if using server env). */
export function aiConfigFromInput(input?: AiConfigInput | null): Partial<AiConfig> {
  if (!input) return {};
  const out: Partial<AiConfig> = {};
  if (input.provider) out.provider = normalizeProvider(input.provider);
  if (input.apiKey?.trim()) out.apiKey = input.apiKey.trim();
  if (input.model?.trim()) out.model = input.model.trim();
  if (input.baseUrl?.trim()) out.baseUrl = input.baseUrl.trim().replace(/\/$/, "");
  return out;
}

function envKeyForProvider(provider: AiProvider): string | undefined {
  if (provider === "openai") return process.env.OPENAI_API_KEY?.trim();
  if (provider === "anthropic") return process.env.ANTHROPIC_API_KEY?.trim();
  return (
    process.env.AIMLAPI_KEY?.trim() ||
    process.env.AIML_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim()
  );
}

function envModelForProvider(provider: AiProvider): string | undefined {
  if (provider === "openai") return process.env.OPENAI_MODEL?.trim();
  if (provider === "anthropic") return process.env.ANTHROPIC_MODEL?.trim();
  return process.env.AIMLAPI_MODEL?.trim() || process.env.OPENAI_MODEL?.trim();
}

/** Resolve credentials: explicit request config wins, then server .env.local */
export function resolveAiConfig(override?: Partial<AiConfig>): AiConfig {
  const provider = override?.provider ?? normalizeProvider(process.env.AI_PROVIDER);
  const apiKey = override?.apiKey?.trim() || envKeyForProvider(provider) || "";
  const model = override?.model?.trim() || envModelForProvider(provider) || DEFAULT_MODELS[provider];

  const baseUrl =
    override?.baseUrl?.trim() ||
    process.env.AIMLAPI_BASE_URL?.trim() ||
    process.env.OPENAI_BASE_URL?.trim() ||
    defaultBaseUrl(provider);

  if (!apiKey) {
    throw new Error(
      "No API key configured. Open Settings and add your AI/ML API key, or set AIMLAPI_KEY in web-poc/.env.local",
    );
  }

  return { provider, apiKey, model, baseUrl };
}

export function serverEnvStatus(): {
  hasAimlapiKey: boolean;
  hasAnthropicKey: boolean;
  hasOpenaiKey: boolean;
  defaultProvider: AiProvider;
  aimlapiBaseUrl: string;
} {
  return {
    hasAimlapiKey: Boolean(
      process.env.AIMLAPI_KEY?.trim() ||
        process.env.AIML_API_KEY?.trim(),
    ),
    hasAnthropicKey: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    hasOpenaiKey: Boolean(process.env.OPENAI_API_KEY?.trim()),
    defaultProvider: normalizeProvider(process.env.AI_PROVIDER),
    aimlapiBaseUrl: process.env.AIMLAPI_BASE_URL?.trim() || AIMLAPI_DEFAULT_BASE_URL,
  };
}
