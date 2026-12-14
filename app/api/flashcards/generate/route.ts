import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

type GeneratedCard = { front: string; back: string };

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!supabaseUrl || !supabaseKey) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  if (!apiKey) return NextResponse.json({ error: "Add OPENROUTER_API_KEY to the server environment to enable AI flashcards." }, { status: 503 });

  const accessToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!accessToken) return NextResponse.json({ error: "Sign in to generate flashcards." }, { status: 401 });
  const authClient = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser(accessToken);
  if (authError || !user) return NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 });

  let body: { topicId?: unknown };
  try { body = await request.json() as { topicId?: unknown }; }
  catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (typeof body.topicId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.topicId)) {
    return NextResponse.json({ error: "Choose a valid topic." }, { status: 400 });
  }

  const { data: topic, error: topicError } = await authClient.from("topics")
    .select("name,category,notes,resource_url").eq("id", body.topicId).eq("user_id", user.id).single();
  if (topicError || !topic) return NextResponse.json({ error: "Topic not found." }, { status: 404 });

  const model = process.env.OPENROUTER_MODEL || "openrouter/free";
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.headers.get("origin") || "http://localhost:3000";
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
        "HTTP-Referer": origin,
        "X-Title": "Recall spaced repetition",
      },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        model,
        temperature: 0.25,
        // Reasoning tokens count against max_tokens on OpenRouter. Keep the
        // reasoning effort modest and leave enough budget for the JSON cards.
        max_tokens: 2400,
        reasoning: { effort: "low" },
        messages: [
          { role: "system", content: "Create exactly three useful spaced-repetition flashcards for a learner. Ground answers only in the provided topic and notes; when notes are empty, explain standard core knowledge carefully. Output JSON only in this shape: {\"cards\":[{\"front\":\"a clear recall question\",\"back\":\"a concise accurate answer\"}]}. Avoid duplicate cards, trivia, markdown, and claims that are not needed to answer the question." },
          { role: "user", content: `Topic: ${topic.name}\nCategory: ${topic.category}\nNotes: ${topic.notes || "No notes supplied; make concise foundational cards from the topic."}\nReference link (context only, do not claim you opened it): ${topic.resource_url || "none"}` },
        ],
      }),
    });
    const payload = await response.json() as {
      choices?: {
        finish_reason?: string | null;
        message?: { content?: string | Array<{ type?: string; text?: string }> | null };
      }[];
      error?: { message?: string };
      usage?: { completion_tokens_details?: { reasoning_tokens?: number } };
    };
    if (!response.ok) {
      const status = response.status === 429 ? 429 : 502;
      const detail = payload.error?.message?.slice(0, 240);
      const message = response.status === 429
        ? "OpenRouter's free request limit was reached. Try again later."
        : `AI provider error${detail ? `: ${detail}` : ` (${response.status})`}`;
      return NextResponse.json({ error: message }, { status });
    }
    const choice = payload.choices?.[0];
    const rawContent = choice?.message?.content;
    const content = typeof rawContent === "string"
      ? rawContent.trim()
      : Array.isArray(rawContent)
        ? rawContent.map((part) => part.type === "text" ? part.text || "" : "").join("\n").trim()
        : "";
    if (!content) {
      const exhausted = choice?.finish_reason === "length";
      const message = exhausted
        ? "The AI used its response budget before creating flashcards. Try again, or set OPENROUTER_MODEL to a non-reasoning chat model."
        : "The AI model returned no flashcard text. Try again, or choose a different model in OPENROUTER_MODEL.";
      return NextResponse.json({
        error: message,
        ...(process.env.NODE_ENV !== "production" ? {
          diagnostic: {
            model,
            finishReason: choice?.finish_reason || "unknown",
            reasoningTokens: payload.usage?.completion_tokens_details?.reasoning_tokens ?? null,
          },
        } : {}),
      }, { status: 502 });
    }

    const firstBrace = content.indexOf("{");
    const lastBrace = content.lastIndexOf("}");
    if (firstBrace < 0 || lastBrace <= firstBrace) return NextResponse.json({ error: "The AI response did not contain valid flashcards. Try again." }, { status: 502 });
    let generated: { cards?: unknown };
    try { generated = JSON.parse(content.slice(firstBrace, lastBrace + 1)) as { cards?: unknown }; }
    catch { return NextResponse.json({ error: "The AI response was not valid JSON. Try again." }, { status: 502 }); }
    if (!Array.isArray(generated.cards)) return NextResponse.json({ error: "The AI response did not contain flashcards." }, { status: 502 });
    const cards: GeneratedCard[] = generated.cards.slice(0, 3).flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const card = item as Record<string, unknown>;
      if (typeof card.front !== "string" || typeof card.back !== "string") return [];
      const front = card.front.trim().slice(0, 500);
      const back = card.back.trim().slice(0, 1200);
      return front && back ? [{ front, back }] : [];
    });
    if (!cards.length) return NextResponse.json({ error: "The AI could not create valid cards. Try adding more notes." }, { status: 502 });
    return NextResponse.json({ cards });
  } catch (error) {
    const detail = error instanceof Error && error.name === "TimeoutError"
      ? "The AI provider took too long to respond."
      : "Could not connect to the AI provider. Please try again.";
    return NextResponse.json({ error: detail }, { status: 503 });
  }
}
