import type { LiveServerEvent } from "./types.ts";

type Listener = (event: LiveServerEvent) => void;

interface DrawlelEventHub {
  listeners: Set<Listener>;
}

const globalKey = "__drawlel_event_hub__";

function getHub(): DrawlelEventHub {
  const g = globalThis as Record<string, unknown>;
  if (!g[globalKey]) {
    g[globalKey] = { listeners: new Set<Listener>() };
  }
  return g[globalKey] as DrawlelEventHub;
}

export function subscribeLiveEvents(listener: Listener): () => void {
  const hub = getHub();
  hub.listeners.add(listener);
  return () => {
    hub.listeners.delete(listener);
  };
}

export function emitLiveEvent(event: LiveServerEvent): void {
  const hub = getHub();
  for (const listener of hub.listeners) {
    try {
      listener(event);
    } catch {
      // Ignore closed subscriber errors
    }
  }
}
