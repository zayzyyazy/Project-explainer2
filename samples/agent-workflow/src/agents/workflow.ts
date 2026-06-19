/**
 * Supervisor routes customer message to Doer agent, then Tool Executor.
 * Band room handoffs when available; local fallback otherwise.
 */
import { StateGraph, END } from "@langchain/langgraph";
import { supervisorNode } from "./nodes/supervisor";
import { doerNode } from "./nodes/doer";
import { toolExecutorNode } from "./nodes/tool-executor";

export type AgentState = {
  customerMessage: string;
  assignedAgent?: string;
  toolCalls: Array<{ name: string; args: Record<string, unknown>; result?: unknown }>;
  customerFacingReply?: string;
  orderPlaced?: boolean;
  sideEffectCreated?: boolean;
};

const workflow = new StateGraph<AgentState>({
  channels: {
    customerMessage: null,
    toolCalls: null,
  },
})
  .addNode("supervisor", supervisorNode)
  .addNode("doer", doerNode)
  .addNode("tool_executor", toolExecutorNode)
  .addEdge("supervisor", "doer")
  .addEdge("doer", "tool_executor")
  .addEdge("tool_executor", END);

export const supportGraph = workflow.compile();
