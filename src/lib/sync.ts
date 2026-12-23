"use client";

import type { SyncMessage } from "./types";

const channelName = (slug: string) => `drawlel-sync:${slug}`;
const storageKey = (slug: string) => `drawlel:sync:${slug}`;
const stateCacheKey = (slug: string) => `drawlel:state:${slug}`;

export function createClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `client-${Math.random().toString(36).slice(2, 10)}`;
}

export function readCachedSyncState(
  slug: string
): Extract<SyncMessage, { type: "STATE_UPDATE" }> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(stateCacheKey(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SyncMessage;
    if (parsed && parsed.type === "STATE_UPDATE" && parsed.slug === slug) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export interface SyncBus {
  publish: (msg: SyncMessage) => void;
  close: () => void;
}

export function createSyncBus(
  slug: string,
  senderId: string,
  onMessage: (msg: SyncMessage) => void
): SyncBus {
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel(channelName(slug))
      : null;

  const handleIncoming = (msg: SyncMessage | null | undefined) => {
    if (!msg || typeof msg !== "object") return;
    if (msg.slug !== slug || msg.senderId === senderId) return;
    onMessage(msg);
  };

  if (channel) {
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      handleIncoming(event.data);
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey(slug) || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as SyncMessage;
      handleIncoming(parsed);
    } catch {
      // Ignore malformed cross-tab messages
    }
  };

  window.addEventListener("storage", onStorage);

  const publish = (msg: SyncMessage) => {
    if (msg.type === "STATE_UPDATE") {
      try {
        window.localStorage.setItem(stateCacheKey(slug), JSON.stringify(msg));
      } catch {
        // Ignore storage quota errors
      }
    }
    if (channel) {
      try {
        channel.postMessage(msg);
      } catch {
        // Ignore closed channel
      }
    }
    try {
      window.localStorage.setItem(storageKey(slug), JSON.stringify(msg));
    } catch {
      // Ignore storage quota errors
    }
  };

  const close = () => {
    window.removeEventListener("storage", onStorage);
    if (channel) {
      channel.close();
    }
  };

  return { publish, close };
}
