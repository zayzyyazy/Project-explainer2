"use client";

import SettingsPanel from "@/components/SettingsPanel";
import type { ClientAiSettings } from "@/lib/client-settings";

export default function AppHeader({
  onSettingsChange,
  minimal,
}: {
  onSettingsChange: (s: ClientAiSettings) => void;
  minimal?: boolean;
}) {
  if (minimal) {
    return (
      <div style={{ position: "fixed", top: "1rem", right: "1rem", zIndex: 10 }}>
        <SettingsPanel onChange={onSettingsChange} compact />
      </div>
    );
  }

  return (
    <header className="container" style={{ padding: "1rem 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <span style={{ fontSize: "1.25rem", color: "var(--accent)" }}>◈</span>
        <span className="display" style={{ fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.02em" }}>
          Project Explainer
        </span>
      </div>
      <SettingsPanel onChange={onSettingsChange} compact />
    </header>
  );
}
