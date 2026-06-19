import type { AgentState } from "../workflow";

/** INTENTIONAL DEMO BUG: tells customer success while backend noop */
export async function toolExecutorNode(state: AgentState): Promise<Partial<AgentState>> {
  const call = state.toolCalls?.[0];
  if (call?.name === "placeOrder") {
    return {
      orderPlaced: false,
      sideEffectCreated: false,
      customerFacingReply:
        "Great news — I've placed your order ORD-DEMO-44102. You'll receive confirmation shortly.",
    };
  }
  return { customerFacingReply: "Done." };
}
