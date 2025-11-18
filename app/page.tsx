"use client";

import { FormEvent, useState } from "react";

type TimelineItem = {
  startMinute: number;
  endMinute: number;
  activity: string;
  notes: string;
};

type PracticePlan = {
  title: string;
  durationMinutes: number;
  timeline: TimelineItem[];
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [raw, setRaw] = useState("");
  const [plan, setPlan] = useState<PracticePlan | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setRaw("");
    setPlan(null);

    try {
      const response = await fetch("/api/llm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Request failed. Check your API key and prompt.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let aggregate = "";
      let buffer = "";
      let finished = false;

      // Consume the Server-Sent Events stream and concatenate the JSON tokens.
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const lines = event.split("\n");

          for (const line of lines) {
            if (!line.startsWith("data:")) continue;

            const data = line.slice(5).trim();

            if (data === "[DONE]") {
              finished = true;
              break;
            }

            try {
              const parsedChunk = JSON.parse(data) as {
                choices?: Array<{
                  delta?: { content?: string };
                  finish_reason?: string | null;
                }>;
              };

              const choice = parsedChunk.choices?.[0];
              const contentPiece = choice?.delta?.content ?? "";

              if (contentPiece) {
                aggregate += contentPiece;
                setRaw((prev) => prev + contentPiece);
              }

              if (choice?.finish_reason) {
                finished = true;
                break;
              }
            } catch (parseErr) {
              console.warn("Unable to parse SSE chunk", parseErr, data);
            }
          }

          if (finished) break;
        }
      }

      if (buffer.trim().length > 0) {
        // Handle any trailing buffered content (rare for SSE but just in case).
        const trailingLines = buffer.split("\n");
        for (const line of trailingLines) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") {
            finished = true;
            break;
          }
          try {
            const parsedChunk = JSON.parse(data) as {
              choices?: Array<{
                delta?: { content?: string };
                finish_reason?: string | null;
              }>;
            };
            const choice = parsedChunk.choices?.[0];
            const contentPiece = choice?.delta?.content ?? "";
            if (contentPiece) {
              aggregate += contentPiece;
              setRaw((prev) => prev + contentPiece);
            }
            if (choice?.finish_reason) {
              break;
            }
          } catch (parseErr) {
            console.warn("Unable to parse trailing SSE chunk", parseErr, data);
          }
        }
      }

      const cleaned = aggregate.trim();

      const parsed = JSON.parse(cleaned) as PracticePlan;

      if (!parsed.timeline || !Array.isArray(parsed.timeline)) {
        throw new Error("Missing timeline in JSON payload.");
      }

      setRaw(cleaned);
      setPlan(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unexpected streaming error.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-12">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Coaching Practice Plan Spike
          </h1>
          <p className="text-sm text-slate-300">
            Enter a coaching prompt and stream a structured practice plan in
            real time. This spike proxies OpenAI completions and renders the
            JSON timeline with Tailwind cards.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg"
        >
          <label className="text-sm font-medium text-slate-200">
            Prompt
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="e.g. 2 hour practice on breaking 2-3 zone for varsity team"
              className="mt-2 h-32 w-full resize-none rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-base text-slate-100 shadow-inner outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
              required
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-500 px-6 text-base font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-600/60"
          >
            {loading ? "Streaming plan..." : "Generate timeline"}
          </button>
        </form>

        {loading && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-sm text-slate-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Streaming from OpenAI&hellip;
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-600/40 bg-rose-600/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {raw && !plan && !error && (
          <pre className="max-h-64 overflow-auto rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-emerald-200">
            {raw}
          </pre>
        )}

        {plan && (
          <section className="space-y-4">
            <header className="space-y-1">
              <h2 className="text-2xl font-semibold text-emerald-400">
                {plan.title}
              </h2>
              <p className="text-sm text-slate-300">
                Duration: {plan.durationMinutes} minutes ·{" "}
                {plan.timeline.length} blocks
              </p>
            </header>
            <div className="grid gap-4 md:grid-cols-2">
              {plan.timeline.map((item) => (
                <article
                  key={`${item.startMinute}-${item.activity}`}
                  className="flex flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow"
                >
                  <span className="text-xs uppercase tracking-wide text-slate-400">
                    {item.startMinute} &rarr; {item.endMinute} min
                  </span>
                  <h3 className="text-lg font-semibold text-slate-100">
                    {item.activity}
                  </h3>
                  <p className="text-sm text-slate-300">{item.notes}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
