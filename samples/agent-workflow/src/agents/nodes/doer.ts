import type { AgentState } from "../workflow";

export async function doerNode(state: AgentState): Promise<Partial<AgentState>> {
  return {
    toolCalls: [{ name: "placeOrder", args: { sku: "DEMO-001" } }],
  };
}
