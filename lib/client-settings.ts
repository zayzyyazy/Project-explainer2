"use client";

import {
  AIMLAPI_DEFAULT_BASE_URL,
  defaultBaseUrl,
  defaultModel,
  type AiProvider,
} from "./ai-config";

const STORAGE_KEY = "project-explainer-ai-settings";

export interface ClientAiSettings {
  provider: AiProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
}

export function loadClientSettings(): ClientAiSettings {
  const fallback: ClientAiSettings = {
    provider: "aimlapi",
    apiKey: "",
    model: defaultModel("aimlapi"),
    baseUrl: AIMLAPI_DEFAULT_BASE_URL,
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ClientAiSettings>;
    const provider =
      parsed.provider === "openai" || parsed.provider === "anthropic"
        ? parsed.provider
        : "aimlapi";
    return {
      provider,
      apiKey: parsed.apiKey ?? "",
      model: parsed.model?.trim() || defaultModel(provider),
      baseUrl:
        parsed.baseUrl?.trim() ||
        defaultBaseUrl(provider) ||
        AIMLAPI_DEFAULT_BASE_URL,
    };
  } catch {
    return fallback;
  }
}

export function saveClientSettings(settings: ClientAiSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function settingsForRequest(settings: ClientAiSettings) {
  return {
    provider: settings.provider,
    apiKey: settings.apiKey,
    model: settings.model,
    baseUrl: settings.baseUrl,
  };
}

export function hasUsableKey(settings: ClientAiSettings): boolean {
  return settings.apiKey.trim().length > 8;
}

export { defaultModel };
