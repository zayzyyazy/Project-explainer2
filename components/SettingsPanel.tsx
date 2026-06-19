"use client";

import { useEffect, useState } from "react";
import { AIMLAPI_DEFAULT_BASE_URL, defaultBaseUrl, type AiProvider } from "@/lib/ai-config";
import {
  defaultModel,
  hasUsableKey,
  loadClientSettings,
  saveClientSettings,
  type ClientAiSettings,
} from "@/lib/client-settings";

interface ServerStatus {
  hasAimlapiKey: boolean;
  hasAnthropicKey: boolean;
  hasOpenaiKey: boolean;
  defaultProvider: AiProvider;
  aimlapiBaseUrl: string;
}

export default function SettingsPanel({
  onChange,
  compact = false,
}: {
  onChange: (settings: ClientAiSettings) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState<ClientAiSettings>(() => loadClientSettings());
  const [saved, setSaved] = useState(false);
  const [server, setServer] = useState<ServerStatus | null>(null);

  useEffect(() => {
    setMounted(true);
    const s = loadClientSettings();
    setSettings(s);
    onChange(s);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => setServer(d))
      .catch(() => {});
  }, [onChange]);

  const update = (patch: Partial<ClientAiSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.provider && patch.provider !== prev.provider) {
        if (!patch.model) next.model = defaultModel(patch.provider);
        if (!patch.baseUrl) {
          next.baseUrl = defaultBaseUrl(patch.provider) ?? AIMLAPI_DEFAULT_BASE_URL;
        }
      }
      return next;
    });
    setSaved(false);
  };

  const onSave = () => {
    saveClientSettings(settings);
    onChange(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const clientOk = hasUsableKey(settings);
  const serverOk =
    server &&
    ((settings.provider === "aimlapi" && server.hasAimlapiKey) ||
      (settings.provider === "anthropic" && server.hasAnthropicKey) ||
      (settings.provider === "openai" && server.hasOpenaiKey));
  const ready = clientOk || serverOk;
  const showBaseUrl = settings.provider === "aimlapi" || settings.provider === "openai";

  if (compact) {
    return (
      <>
        <button
          type="button"
          className="btn"
          onClick={() => setOpen(true)}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: mounted && ready ? "var(--cyan)" : "var(--accent)",
              boxShadow: mounted && ready ? "0 0 8px var(--cyan)" : undefined,
            }}
          />
          AI settings
        </button>

        {open && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 100,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "1rem",
            }}
            onClick={() => setOpen(false)}
          >
            <div className="card" style={{ maxWidth: 480, width: "100%" }} onClick={(e) => e.stopPropagation()}>
              <SettingsForm
                settings={settings}
                update={update}
                onSave={onSave}
                saved={saved}
                ready={!!ready}
                serverOk={!!serverOk}
                clientOk={clientOk}
                showBaseUrl={showBaseUrl}
                onClose={() => setOpen(false)}
              />
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="card" style={{ marginBottom: "1rem" }}>
      <SettingsForm
        settings={settings}
        update={update}
        onSave={onSave}
        saved={saved}
        ready={!!ready}
        serverOk={!!serverOk}
        clientOk={clientOk}
        showBaseUrl={showBaseUrl}
      />
    </div>
  );
}

function SettingsForm({
  settings,
  update,
  onSave,
  saved,
  ready,
  serverOk,
  clientOk,
  showBaseUrl,
  onClose,
}: {
  settings: ClientAiSettings;
  update: (patch: Partial<ClientAiSettings>) => void;
  onSave: () => void;
  saved: boolean;
  ready: boolean;
  serverOk: boolean;
  clientOk: boolean;
  showBaseUrl: boolean;
  onClose?: () => void;
}) {
  return (
  <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
      <div>
        <h2 className="card-title" style={{ margin: 0 }}>AI settings</h2>
        <p className="muted" style={{ margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
          {ready ? (
            <span className="badge badge-high">API key ready</span>
          ) : (
            <span className="badge badge-medium">Add API key to analyze</span>
          )}
          {" "}· stored in browser only
        </p>
      </div>
      {onClose ? (
        <button type="button" className="btn btn-ghost" onClick={onClose}>✕</button>
      ) : null}
    </div>

    <div style={{ display: "grid", gap: "0.75rem" }}>
      <label className="field">
        <span>Provider</span>
        <select
          value={settings.provider}
          onChange={(e) => update({ provider: e.target.value as AiProvider })}
        >
          <option value="aimlapi">AI/ML API (aimlapi.com)</option>
          <option value="anthropic">Anthropic direct</option>
          <option value="openai">OpenAI direct</option>
        </select>
      </label>

      {showBaseUrl && (
        <label className="field">
          <span>Base URL</span>
          <input
            type="url"
            value={settings.baseUrl}
            onChange={(e) => update({ baseUrl: e.target.value })}
            placeholder={AIMLAPI_DEFAULT_BASE_URL}
          />
        </label>
      )}

      <label className="field">
        <span>API key</span>
        <input
          type="password"
          autoComplete="off"
          placeholder="Your API key"
          value={settings.apiKey}
          onChange={(e) => update({ apiKey: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Model</span>
        <input
          type="text"
          value={settings.model}
          onChange={(e) => update({ model: e.target.value })}
          placeholder={defaultModel(settings.provider)}
        />
      </label>

      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <button type="button" className="btn btn-primary" onClick={onSave}>
          Save settings
        </button>
        {saved && <span className="muted">Saved</span>}
      </div>

      <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
        {serverOk && !clientOk && (
          <>Server fallback: <code className="mono">.env.local</code> has a key.</>
        )}
        {!ready && (
          <>
            Get a key at{" "}
            <a href="https://aimlapi.com/" target="_blank" rel="noreferrer">aimlapi.com</a>.
          </>
        )}
      </p>
    </div>
  </div>
  );
}
