import { subscribeLiveEvents } from "@/lib/events";
import { guardLocalRequest } from "@/lib/requestGuard";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = guardLocalRequest(request);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const slugFilter = searchParams.get("slug");
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const send = (payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
          );
        } catch {
          cleanup?.();
        }
      };

      const unsubscribe = subscribeLiveEvents((event) => {
        if (
          slugFilter &&
          event.type !== "board_list_changed" &&
          event.slug !== slugFilter
        ) {
          return;
        }
        send(event);
      });

      const keepAlive = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          cleanup?.();
        }
      }, 15000);

      const onAbort = () => {
        cleanup?.();
      };

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(keepAlive);
        unsubscribe();
        request.signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      if (request.signal.aborted) {
        cleanup();
        return;
      }
      request.signal.addEventListener("abort", onAbort, { once: true });
      send({ type: "connected", timestamp: Date.now() });
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
