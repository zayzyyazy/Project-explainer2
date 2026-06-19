"use client";

import { useRef, useState, type InputHTMLAttributes } from "react";
import { motion } from "framer-motion";
import type { SampleMeta } from "@/lib/types";
import type { SavedProject } from "@/lib/project-store";
import { visualForArchetype } from "@/lib/project-store";
import { isFolderFileList } from "@/lib/folder-upload";

const ARCHETYPE_COLORS: Record<string, string> = {
  violet: "card-accent-violet",
  cyan: "card-accent-cyan",
  amber: "card-accent-amber",
  teal: "card-accent-cyan",
  slate: "",
};

function ProjectCard({
  title,
  description,
  archetype,
  badge,
  onClick,
  disabled,
  index,
}: {
  title: string;
  description: string;
  archetype: string;
  badge?: string;
  onClick: () => void;
  disabled?: boolean;
  index: number;
}) {
  const vis = visualForArchetype(archetype);
  const accent = ARCHETYPE_COLORS[vis.hue] ?? "";

  return (
    <motion.button
      type="button"
      className={`card card-interactive ${accent}`}
      style={{ textAlign: "left", width: "100%", border: "none" }}
      onClick={onClick}
      disabled={disabled}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.45 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
        <span style={{ fontSize: "1.5rem", opacity: 0.9 }}>{vis.icon}</span>
        {badge ? <span className="badge badge-medium">{badge}</span> : null}
      </div>
      <p className="card-title">{title}</p>
      <p className="muted" style={{ fontSize: "0.88rem", margin: "0 0 0.75rem", minHeight: 40 }}>
        {description}
      </p>
      <span className="badge">{archetype}</span>
    </motion.button>
  );
}

export default function WorkspaceView({
  samples,
  saved,
  loading,
  onSample,
  onUploadZip,
  onUploadFolder,
  onOpenSaved,
  onBack,
}: {
  samples: SampleMeta[];
  saved: SavedProject[];
  loading: boolean;
  onSample: (id: string) => void;
  onUploadZip: (file: File) => void;
  onUploadFolder: (files: FileList | File[]) => void;
  onOpenSaved: (p: SavedProject) => void;
  onBack: () => void;
}) {
  const [drag, setDrag] = useState(false);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (fileList: FileList) => {
    if (!fileList.length) return;
    if (isFolderFileList(fileList)) {
      onUploadFolder(fileList);
      return;
    }
    const f = fileList[0];
    if (f?.name.toLowerCase().endsWith(".zip")) {
      onUploadZip(f);
    }
  };

  return (
    <div className="container" style={{ padding: "1.5rem 0 4rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <button type="button" className="btn btn-ghost" onClick={onBack} style={{ paddingLeft: 0, marginBottom: "0.5rem" }}>
            ← Back
          </button>
          <h1 className="display" style={{ fontSize: "1.75rem", margin: 0, color: "var(--text)" }}>Project desk</h1>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>Pick a sample or upload a folder / ZIP</p>
        </div>
      </header>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: "2rem" }}
      >
        <p className="card-label">Try a sample</p>
        <div className="grid grid-3">
          {samples.map((s, i) => (
            <ProjectCard
              key={s.id}
              title={s.label}
              description={s.description}
              archetype={s.expectedArchetype}
              badge="Demo"
              onClick={() => onSample(s.id)}
              disabled={loading}
              index={i}
            />
          ))}
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        style={{ marginBottom: "2rem" }}
      >
        <p className="card-label">Upload your project</p>
        <div
          className={`upload-zone ${drag ? "drag-over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            handleDrop(e.dataTransfer.files);
          }}
        >
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip"
            disabled={loading}
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadZip(f);
              e.target.value = "";
            }}
          />
          <input
            ref={folderInputRef}
            type="file"
            disabled={loading}
            hidden
            multiple
            onChange={(e) => {
              const list = e.target.files;
              if (list?.length) onUploadFolder(list);
              e.target.value = "";
            }}
            {...({ webkitdirectory: "", directory: "" } as InputHTMLAttributes<HTMLInputElement>)}
          />

          <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📁</div>
          <p style={{ margin: "0 0 0.35rem", fontWeight: 600 }}>Drop a folder or ZIP</p>
          <p className="muted" style={{ margin: "0 0 1rem", fontSize: "0.88rem" }}>
            README + src at root or one nested level · node_modules skipped automatically
          </p>
          <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading}
              onClick={() => folderInputRef.current?.click()}
            >
              Choose folder
            </button>
            <button
              type="button"
              className="btn"
              disabled={loading}
              onClick={() => zipInputRef.current?.click()}
            >
              Choose ZIP
            </button>
          </div>
        </div>
      </motion.section>

      {saved.length > 0 && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
        >
          <p className="card-label">Recent investigations</p>
          <div className="grid grid-3">
            {saved.map((p, i) => (
              <ProjectCard
                key={p.id}
                title={p.label}
                description={p.summary.slice(0, 100) + (p.summary.length > 100 ? "…" : "")}
                archetype={p.archetype}
                onClick={() => onOpenSaved(p)}
                disabled={loading}
                index={i}
              />
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
}
