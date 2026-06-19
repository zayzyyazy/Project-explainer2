import type { AgentState } from "../workflow";

export async function supervisorNode(state: AgentState): Promise<Partial<AgentState>> {
  const needsOrder = /order|bestell/i.test(state.customerMessage);
  return {
    assignedAgent: needsOrder ? "doer" : "doer",
    customerFacingReply: "Routing to specialist…",
  };
}
