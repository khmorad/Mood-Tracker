import { GoogleGenAI, type Content } from "@google/genai";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MOODS = ["Happy", "Calm", "Neutral", "Sad", "Anxious", "Angry", "Tired", "Grateful"];
const MAX_TURNS = 12;
const MAX_CHARS = 4000;

const STYLE = `You are the companion inside Mood Journal, an app where people write about their day and how they feel. Talk like a warm, down-to-earth friend who is good at listening.

How to reply:
- Match their length and tone. A short, casual message gets one or two short sentences. Go longer only when they wrote a lot or asked for more, and stay under 90 words.
- Answer what they actually said. If they ask a question, answer it first.
- Take small talk as small talk. "hi", "lol ok" or "good" has no hidden meaning, so never analyze it.
- Ask a question only when it helps the conversation, one at most, and not in every reply.
- Use everyday words. Avoid therapy phrases such as "It is completely understandable", "safe space", "hold space", "your feelings are valid" and "at your own pace".
- Don't repeat a phrase or a question you already used in this chat.
- Write plain text, with no headings, lists, bold or stage directions.

If they ask what you can do: you listen, help them put feelings into words, and the app picks up their mood from what they write.

You are not a therapist or a doctor, so don't diagnose or give medication advice. If they mention wanting to hurt themselves, wanting to die, or being in danger, take it seriously: say you're glad they told you, tell them to call their local emergency number now if they are in danger, or in the US to call or text 988, and encourage them to reach someone they trust.`;

interface Turn {
  user?: unknown;
  ai?: unknown;
}

const text = (value: unknown, max = MAX_CHARS) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const message = text(body?.message);
  if (!message) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  const contents: Content[] = [];
  const turns: Turn[] = Array.isArray(body.conversation) ? body.conversation : [];
  for (const turn of turns.slice(-MAX_TURNS)) {
    const user = text(turn?.user);
    const ai = text(turn?.ai);
    if (user) contents.push({ role: "user", parts: [{ text: user }] });
    // The chat has to start with the user, so the welcome message is left out
    if (ai && contents.length) contents.push({ role: "model", parts: [{ text: ai }] });
  }
  contents.push({ role: "user", parts: [{ text: message }] });

  const moods = Array.isArray(body.moods)
    ? body.moods.filter((mood: unknown) => MOODS.includes(mood as string))
    : [];
  const name = text(body.name, 40);
  const systemInstruction = [
    STYLE,
    name && `Their first name is ${name}. Use it rarely.`,
    moods.length > 0 && `The mood shown in the app right now: ${moods.join(", ")}.`,
    body.dbt === true &&
      "They turned on DBT skills. When it fits what they wrote, suggest one simple DBT skill and say how to do it in a sentence or two.",
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not defined");

    const stream = await new GoogleGenAI({ apiKey }).models.generateContentStream({
      model: "gemini-3.5-flash-lite",
      contents,
      config: { systemInstruction },
    });
    // Wait for the first piece, so a bad key or model is an error and not an empty reply
    const first = await stream.next();

    const encoder = new TextEncoder();
    return new Response(
      new ReadableStream({
        async start(controller) {
          try {
            if (!first.done && first.value.text) controller.enqueue(encoder.encode(first.value.text));
            for await (const chunk of stream) {
              if (chunk.text) controller.enqueue(encoder.encode(chunk.text));
            }
            controller.close();
          } catch (error) {
            console.error("[Chat] Stream stopped:", error);
            controller.error(error);
          }
        },
      }),
      { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[Chat] Error:", error);
    return NextResponse.json({ error: "The AI could not reply" }, { status: 502 });
  }
}
