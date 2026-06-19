<p align="center">
  <img src="docs/screenshots/01-welcome.png" alt="Project Explainer welcome screen" width="900" />
</p>

<h1 align="center">Project Explainer</h1>

<p align="center">
  <strong>You inherited a repo. Now what?</strong><br/>
  Drop a folder or ZIP — get what it does, what it's built with, how to run it, and what to watch out for.<br/>
  <em>Without pretending the README told the truth.</em>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#screenshots">Screenshots</a>
</p>

---

## The problem

You just got handed a codebase. Maybe from a contractor, a acquired startup, or your own project from six months ago. The README is vague. The stack is unclear. Nobody knows which env vars matter or whether Stripe webhooks are actually wired.

**Generic AI chat** gives you a fluffy summary. **Project Explainer** is an **inheritance desk** — structured, evidence-backed, and built for the first hour with a strange repo.

---

## Features

| | |
|---|---|
| **Folder + ZIP upload** | Drag a project folder or ZIP — no GitHub URL required |
| **Archetype detection** | Web SaaS, API service, multi-agent workflow, automation, desktop app, MCP server… |
| **Card-based report** | What it is · Stack · Architecture · App use · Run & deploy · Risks |
| **Expand** | Go deeper on any card with code-grounded follow-ups (not generic fluff) |
| **Ask AI** | Floating panel scoped to the repo you're investigating |
| **Built-in samples** | Three intentionally messy demo repos to try instantly |
| **README vs reality** | Surfaces where docs oversell what the code actually ships |

---

## Screenshots

### Welcome — the inheritance desk

<p align="center">
  <img src="docs/screenshots/01-welcome.png" alt="Welcome screen" width="800" />
</p>

### Workspace — samples, folder picker, ZIP upload

<p align="center">
  <img src="docs/screenshots/02-workspace.png" alt="Workspace view" width="800" />
</p>

### Investigation in progress

<p align="center">
  <img src="docs/screenshots/04-analyzing.png" alt="Analyzing progress" width="800" />
</p>

### Report — the full picture in minutes

<p align="center">
  <img src="docs/screenshots/05-report.png" alt="Investigation report" width="800" />
</p>

### Expand — code-level depth per section

<p align="center">
  <img src="docs/screenshots/06-expand.png" alt="Expanded section with code context" width="800" />
</p>

### AI settings — browser-local keys

<p align="center">
  <img src="docs/screenshots/03-settings.png" alt="AI settings panel" width="480" />
</p>

---

## Quick start

### Prerequisites

- **Node.js 20+**
- An API key from [AI/ML API](https://aimlapi.com), Anthropic, or OpenAI

### Run locally

```bash
git clone https://github.com/zayzyyazy/Project-explainer2.git
cd Project-explainer2
npm install
cp .env.example .env.local   # optional server-side fallback key
npm run dev
```

Open **http://localhost:3456**

1. Click **Open the desk**
2. Try a **sample project** or upload your own folder / ZIP
3. Read the report — hit **Expand** on any card for more depth

> **Tip:** Use `npm run dev:clean` if you hit a stale `.next` cache after switching branches.

### API key options

| Method | Where |
|--------|--------|
| **Browser (recommended)** | AI settings panel → stored in `localStorage` only |
| **Server fallback** | `.env.local` — see `.env.example` |

---

## How it works

```
Upload folder/ZIP
       ↓
 README-first scanner (skips node_modules, .git, etc.)
       ↓
 Deterministic extractors (routes, env vars, deps, agent nodes…)
       ↓
 Archetype classifier (rules + signals)
       ↓
 LLM → structured JSON report
       ↓
 Card UI + Expand / Ask AI (grounded on scanned file snippets)
```

**Scanner** reads README, configs, and priority source paths — not the whole tree.

**Extractors** pull routes, `package.json` scripts, `.env.example` vars, Prisma models, LangGraph nodes before the LLM guesses.

**Expand** picks entry-point files per section, sends structural sketches + report context, and forbids function-catalog regurgitation.

---

## Sample projects

Bundled under `samples/` — each designed to stress-test the inheritance desk:

| Sample | Archetype | What's messy |
|--------|-----------|--------------|
| **Support Agent Desk** | Multi-Agent Workflow | Vague README, LangGraph, tool failures |
| **BookEasy SaaS** | Web SaaS | Incomplete onboarding, Stripe, Prisma |
| **Webhook Worker** | Automation / Integration | Undocumented API, BullMQ, webhook gaps |

---

## Tech stack

- **Next.js 15** (App Router) · **React 19** · **TypeScript**
- **Framer Motion** for UI motion
- **adm-zip** for ZIP uploads
- LLM providers: AI/ML API, Anthropic, OpenAI-compatible endpoints

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server on port **3456** |
| `npm run dev:clean` | Wipe `.next` and start fresh |
| `npm run build` | Production build (blocks if dev server is running) |
| `node scripts/capture-screenshots.mjs` | Regenerate README screenshots |

---

## Project structure

```
app/              Next.js routes + API (analyze, follow-up, settings)
components/       Welcome, workspace, report cards, Ask AI
lib/              Scanner, extractors, archetype, prompts, LLM, expand context
samples/          Demo repos for hackathon demos
docs/screenshots/ README images
```

---

## Hackathon / demo tips

1. Start with **Webhook Worker** sample — risks and README gaps show well
2. Upload a **real inherited repo** as the closer
3. Hit **Expand** on **Watch out** to show code-grounded depth
4. Mention **README vs reality** in the report header

---

## License

MIT — use it, fork it, inherit someone's codebase with it.

---

<p align="center">
  <sub>Built for hackathons, handoffs, and "what did we even buy?" moments.</sub>
</p>
