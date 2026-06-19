import path from "path";
import type { SampleMeta } from "./types";

export const SAMPLES: SampleMeta[] = [
  {
    id: "agent-workflow",
    label: "Support Agent Desk",
    description: "Messy README · LangGraph multi-agent · intentional tool failure demo",
    expectedArchetype: "Multi-Agent Workflow",
  },
  {
    id: "saas-mvp",
    label: "BookEasy SaaS",
    description: "Vague README · Next.js + Prisma + Stripe + incomplete onboarding",
    expectedArchetype: "Web SaaS",
  },
  {
    id: "api-service",
    label: "Webhook Worker",
    description: "Undocumented API · Fastify + BullMQ · Stripe/Shopify webhooks",
    expectedArchetype: "Automation / Integration",
  },
];

export function samplePath(id: string): string {
  const safe = SAMPLES.find((s) => s.id === id);
  if (!safe) throw new Error(`Unknown sample: ${id}`);
  return path.join(process.cwd(), "samples", id);
}
