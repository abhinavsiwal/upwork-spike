import { NextResponse } from "next/server";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

export const runtime = "edge";

export async function POST(req: Request) {
  try {
    const { prompt } = (await req.json()) as { prompt?: string };

    if (!prompt || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: "Prompt is required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY" },
        { status: 500 }
      );
    }

    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        stream: true,
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content: [
              {
                type: "text",
                text: [
                  "You are an elite basketball coaching assistant.",
                  "Return only valid JSON with top-level keys: title, durationMinutes, timeline.",
                  "Respond in this exact JSON schema:",
                  '{ "title": string, "durationMinutes": number, "timeline": [ { "startMinute": number, "endMinute": number, "activity": string, "notes": string } ] }',
                  "Do not wrap in markdown. Do not include explanations or additional text. Ensure the JSON is syntactically valid.",
                ].join(" "),
              },
            ],
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Create a detailed practice timeline. Prompt: ${prompt}`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok || !response.body) {
      const errorText = await response.text();
      return NextResponse.json(
        {
          error: "OpenAI request failed",
          details: errorText,
        },
        { status: response.status || 500 }
      );
    }

    // Forward OpenAI's Server-Sent Events (SSE) stream to the browser unchanged.
    const openAIStream = new ReadableStream({
      async start(controller) {
        const reader = response.body!.getReader();

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
        } catch (err) {
          controller.error(err);
        } finally {
          controller.close();
          reader.releaseLock();
        }
      },
    });

    return new Response(openAIStream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("LLM route error", error);
    return NextResponse.json(
      { error: "Unexpected server error" },
      { status: 500 }
    );
  }
}

/**
 * To switch to Anthropic:
 *  - Replace OPENAI_URL with Anthropic's streaming endpoint.
 *  - Adjust headers/body per Anthropic API.
 *  - Ensure you continue to forward the ReadableStream without buffering.
 */

