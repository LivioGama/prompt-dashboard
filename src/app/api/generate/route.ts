import { z } from "zod";
import { streamDashboard } from "@/lib/ai/generate";
import { checkPrompt } from "@/lib/ai/guard";
import { findCached, newEntryId, restoreCached, saveToGallery, updateInGallery } from "@/lib/server/gallery";
import type { StreamEvent } from "@/lib/spec/stream";
import { validateDashboard } from "@/lib/spec/validate";
import { clientKey, rateLimit } from "@/lib/server/rate-limit";

export const maxDuration = 300;

const bodySchema = z.object({
  prompt: z.string().trim().min(3).max(600),
  edit: z.object({ id: z.string().max(40), ownerKey: z.string().max(80), spec: z.unknown() }).optional(),
});

// Streams NDJSON. The topic/safety guard runs in parallel and aborts the generation
// on a "no"; each widget is pushed as soon as it is complete and validated; the
// finished dashboard is saved to the shared gallery.
export const POST = async (req: Request) => {
  if (!rateLimit(`gen:${clientKey(req)}`, 8, 10 * 60 * 1000))
    return Response.json({ error: "Too many generations, try again in a few minutes." }, { status: 429 });

  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Prompt must be 3 to 600 characters." }, { status: 400 });
  const { prompt, edit } = body.data;

  const current = edit ? validateDashboard(edit.spec) : undefined;
  if (current && !current.ok) return Response.json({ error: "Current dashboard is invalid." }, { status: 400 });

  const encoder = new TextEncoder();
  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());

  const stream = new ReadableStream<Uint8Array>({
    start: async (controller) => {
      const send = (e: StreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));

      // Same prompt as a stored dashboard (even a deleted one): replay it, no model call.
      // It already passed the guard when it was first built.
      const cached = edit ? null : await findCached(prompt).catch(() => null);
      if (cached) {
        try {
          send({ type: "start", id: cached.id });
          send({ type: "status", message: "Found in the gallery cache" });
          send({ type: "meta", title: cached.spec.title, description: cached.spec.description ?? "" });
          cached.spec.widgets.forEach((widget) => send({ type: "widget", widget }));
          send({ type: "done", dashboard: cached.spec, model: cached.model });
          const { entry, ownerKey } = await restoreCached(cached);
          send({ type: "saved", entry, ownerKey, cached: true });
        } catch (error) {
          console.error("cache replay failed", error);
          send({ type: "error", message: "Generation failed, try again." });
        } finally {
          controller.close();
        }
        return;
      }

      const id = edit?.id ?? newEntryId();
      send({ type: "start", id });

      let rejected: string | null = null;
      let approved = false;
      const buffer: StreamEvent[] = [];
      const guard = checkPrompt(prompt, abort.signal)
        .then((g) => {
          approved = g.allowed;
          if (!g.allowed) {
            rejected = g.reason;
            abort.abort();
          }
          return g.allowed;
        })
        .catch(() => {
          rejected = "Couldn't verify this request, try again.";
          abort.abort();
          return false;
        });

      try {
        let done: Extract<StreamEvent, { type: "done" }> | null = null;
        for await (const event of streamDashboard(prompt, current?.dashboard, abort.signal)) {
          if (rejected) break;
          if (event.type === "done") done = event;
          // Model output is held back until the guard has approved the request.
          else if (!approved) buffer.push(event);
          else {
            buffer.splice(0).forEach(send);
            send(event);
          }
        }
        // Nothing is shown as final nor saved before the guard says yes.
        if (!(await guard) || rejected) {
          send({ type: "rejected", message: rejected ?? "This doesn't look like a dashboard request." });
        } else if (done) {
          buffer.splice(0).forEach(send);
          send(done);
          if (edit) {
            const entry = await updateInGallery(edit.id, edit.ownerKey, done.dashboard, prompt, done.model);
            if (entry) send({ type: "saved", entry });
          } else {
            const { entry, ownerKey } = await saveToGallery(id, done.dashboard, prompt, done.model);
            send({ type: "saved", entry, ownerKey });
          }
        }
      } catch (error) {
        if (rejected) send({ type: "rejected", message: rejected });
        else {
          console.error("generate failed", error);
          send({ type: "error", message: "Generation failed, try again." });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" },
  });
};
