"use client";

import { motion } from "framer-motion";

const FLOATING_FILES = [
  { name: "README.md", status: "skim first", x: 0, delay: 0 },
  { name: "package.json", status: "stack hints", x: 24, delay: 0.15 },
  { name: "src/routes/", status: "what it does", x: 8, delay: 0.3 },
  { name: ".env.example", status: "secrets", x: 32, delay: 0.45 },
];

function FileStackVisual() {
  return (
    <div className="hero-files">
      {FLOATING_FILES.map((f, i) => (
        <motion.div
          key={f.name}
          className="hero-file-card"
          style={{ marginLeft: f.x }}
          initial={{ opacity: 0, x: 40, rotate: 2 }}
          animate={{ opacity: 1, x: 0, rotate: i % 2 === 0 ? -1.5 : 1.5 }}
          transition={{ delay: 0.4 + f.delay, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <span className="hero-file-icon">📄</span>
            <span className="hero-file-name mono">{f.name}</span>
            <span className="hero-file-status">{f.status}</span>
          </motion.div>
        </motion.div>
      ))}
      <motion.div
        className="hero-glow"
        animate={{ opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 4, repeat: Infinity }}
      />
    </div>
  );
}

export default function WelcomeScreen({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="hero">
      <div className="hero-noise" aria-hidden />
      <motion.div
        className="container hero-inner"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="hero-grid">
          <div className="hero-copy">
            <motion.p
              className="hero-eyebrow"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
            >
              Project Explainer
            </motion.p>
            <motion.h1
              className="hero-title display"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.55 }}
            >
              You inherited a repo.
              <br />
              <span className="hero-title-accent">Now what?</span>
            </motion.h1>
            <motion.p
              className="hero-lead"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
            >
              Drop a folder or ZIP. In a few minutes you get what it does, what it&apos;s built with,
              how to run it, and what to watch out for — without pretending the README told the truth.
            </motion.p>
            <motion.div
              className="hero-actions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
            >
              <button type="button" className="btn btn-primary btn-lg" onClick={onEnter}>
                Open the desk
              </button>
              <button type="button" className="btn btn-secondary" onClick={onEnter}>
                Try a sample repo
              </button>
            </motion.div>
            <motion.div
              className="hero-outcomes"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              {[
                { n: "01", t: "What it actually does" },
                { n: "02", t: "Stack + how to run it" },
                { n: "03", t: "Risks before you ship" },
              ].map((o) => (
                <div key={o.n} className="hero-outcome">
                  <span className="hero-outcome-n">{o.n}</span>
                  <span>{o.t}</span>
                </div>
              ))}
            </motion.div>
          </div>
          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.7 }}
          >
            <FileStackVisual />
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
