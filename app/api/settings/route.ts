import { NextResponse } from "next/server";
import { serverEnvStatus } from "@/lib/ai-config";

export async function GET() {
  return NextResponse.json(serverEnvStatus());
}
