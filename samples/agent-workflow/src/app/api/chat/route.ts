import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { supportGraph } from "@/agents/workflow";

const client = new MongoClient(process.env.MONGODB_URI!);

export async function POST(req: Request) {
  const { message } = await req.json();
  const result = await supportGraph.invoke({ customerMessage: message, toolCalls: [] });

  await client.db("support").collection("sessions").insertOne({
    message,
    reply: result.customerFacingReply,
    orderPlaced: result.orderPlaced,
    sideEffectCreated: result.sideEffectCreated,
    at: new Date(),
  });

  return NextResponse.json({ reply: result.customerFacingReply });
}
