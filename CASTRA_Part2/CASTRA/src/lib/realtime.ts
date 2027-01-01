import type { WebSocket } from "ws";

export interface RealtimeClient {
  ws: WebSocket;
  userId: string;
  username: string;
  rooms: Set<string>;
}

export interface RealtimeHub {
  clients: Set<RealtimeClient>;
  emitToRoom(room: string, event: string, payload: unknown): void;
  emitToUser(userId: string, event: string, payload: unknown): void;
  broadcast(event: string, payload: unknown): void;
}

const g = globalThis as unknown as { __castraRealtime?: RealtimeHub };

export function getRealtimeHub(): RealtimeHub {
  if (!g.__castraRealtime) {
    const clients = new Set<RealtimeClient>();
    const send = (ws: WebSocket, event: string, payload: unknown) => {
      if (ws.readyState === 1) {
        try {
          ws.send(JSON.stringify({ event, payload, ts: Date.now() }));
        } catch {
          // Ignore closed socket errors
        }
      }
    };

    g.__castraRealtime = {
      clients,
      emitToRoom(room, event, payload) {
        for (const c of clients) {
          if (c.rooms.has(room)) send(c.ws, event, payload);
        }
      },
      emitToUser(userId, event, payload) {
        for (const c of clients) {
          if (c.userId === userId) send(c.ws, event, payload);
        }
      },
      broadcast(event, payload) {
        for (const c of clients) send(c.ws, event, payload);
      },
    };
  }
  return g.__castraRealtime;
}
