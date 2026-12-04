import { normaliseCode } from "@/lib/codes";
import { getStore } from "@/lib/store";

/**
 * Live updates for one project, as Server-Sent Events.
 *
 * The server checks the project's revision every second and sends a `change`
 * event as soon as it goes up (someone joined, left, added or removed an
 * activity). Clients then fetch the project again. Each stream lasts a few
 * minutes and ends with a `reconnect` event; clients open a new one.
 *
 *   event: ready   data: {"rev": 12}
 *   event: change  data: {"rev": 13}
 *   event: reconnect
 */
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const CHECK_EVERY_MS = 1000;
const PING_EVERY_MS = 15_000;
const STREAM_FOR_MS = 270_000; // a little under maxDuration

export async function GET(req: Request, ctx: RouteContext<"/api/projects/[code]/events">) {
  const code = normaliseCode((await ctx.params).code);
  const store = getStore();
  if (!code || !(await store.getProject(code))) {
    return Response.json({ error: "No project with that code" }, { status: 404, headers: { "cache-control": "no-store" } });
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (text: string) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(text));
        } catch {
          closed = true;
        }
      };
      const close = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      req.signal.addEventListener("abort", close);

      let rev = await store.getRevision(code).catch(() => 0);
      // retry: tells browsers' EventSource how long to wait before reconnecting.
      send(`retry: 1000\nevent: ready\ndata: ${JSON.stringify({ rev })}\n\n`);

      const started = Date.now();
      let lastSent = started;
      while (!closed && Date.now() - started < STREAM_FOR_MS) {
        await new Promise((r) => setTimeout(r, CHECK_EVERY_MS));
        if (closed) break;
        try {
          const next = await store.getRevision(code);
          if (next !== rev) {
            rev = next;
            send(`event: change\ndata: ${JSON.stringify({ rev })}\n\n`);
            lastSent = Date.now();
          }
        } catch {
          /* a failed check is retried on the next tick */
        }
        if (Date.now() - lastSent >= PING_EVERY_MS) {
          send(`: ping\n\n`); // keeps proxies from closing an idle stream
          lastSent = Date.now();
        }
      }
      send(`event: reconnect\ndata: {}\n\n`);
      close();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
