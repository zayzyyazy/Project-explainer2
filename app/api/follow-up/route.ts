import { NextRequest, NextResponse } from "next/server";
import { aiConfigFromInput } from "@/lib/ai-config";
import { callFollowUp, type FollowUpInput } from "@/lib/follow-up";
import type { AnalyzeResponse } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode = body?.mode as "deeper" | "ask" | undefined;
    const result = body?.result as AnalyzeResponse | undefined;

    if (!result?.report) {
      return NextResponse.json({ ok: false, error: "result required" }, { status: 400 });
    }
    if (mode !== "deeper" && mode !== "ask") {
      return NextResponse.json({ ok: false, error: "mode must be deeper or ask" }, { status: 400 });
    }
    if (mode === "ask" && !String(body?.question ?? "").trim()) {
      return NextResponse.json({ ok: false, error: "question required" }, { status: 400 });
    }

    const input: FollowUpInput = {
      mode,
      aspect: body?.aspect ? String(body.aspect) : undefined,
      question: body?.question ? String(body.question) : undefined,
      alreadyShown: body?.alreadyShown ? String(body.alreadyShown) : undefined,
      result,
    };

    const ai = aiConfigFromInput(body?.ai);
    const answer = await callFollowUp(input, ai);

    return NextResponse.json({ ok: true, answer });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
