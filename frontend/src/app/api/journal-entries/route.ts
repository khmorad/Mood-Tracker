import { NextRequest, NextResponse } from "next/server";
import { callBackend } from "@/utils/backend";

export async function GET() {
  return callBackend("/journal-entries/");
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.entry_text || !body?.journal_date) {
    return NextResponse.json(
      { error: "entry_text and journal_date are required" },
      { status: 400 }
    );
  }

  return callBackend("/journal-entries/", "POST", {
    entry_text: body.entry_text,
    AI_response: body.AI_response || "",
    journal_date: body.journal_date,
    episode_flag: body.episode_flag || 0,
  });
}
