import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { WebSocketServer } from "ws";
import { getUserFromRawToken, SESSION_COOKIE_NAME } from "./src/lib/auth";
import { getRealtimeHub, type RealtimeClient } from "./src/lib/realtime";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

function parseCookieHeader(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url || "/", true);
    handle(req, res, parsedUrl);
  });

  const wss = new WebSocketServer({ noServer: true });
  const hub = getRealtimeHub();

  server.on("upgrade", async (req, socket, head) => {
    const { pathname } = parse(req.url || "/", true);
    if (pathname !== "/api/ws") {
      // Let Next.js HMR websocket upgrades pass through in development
      if (dev) return;
      socket.destroy();
      return;
    }

    const cookies = parseCookieHeader(req.headers.cookie);
    const user = await getUserFromRawToken(cookies[SESSION_COOKIE_NAME]);
    if (!user) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req, user);
    });
  });

  wss.on("connection", (ws: import("ws").WebSocket, _req: import("http").IncomingMessage, user: { id: string; username: string }) => {
    const client: RealtimeClient = {
      ws,
      userId: user.id,
      username: user.username,
      rooms: new Set([`user:${user.id}`]),
    };
    hub.clients.add(client);

    ws.send(JSON.stringify({ event: "connected", payload: { userId: user.id, username: user.username }, ts: Date.now() }));

    ws.on("message", (raw: import("ws").RawData) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === "join" && typeof msg.room === "string" && /^battle:[a-zA-Z0-9_-]+$/.test(msg.room)) {
          client.rooms.add(msg.room);
          hub.emitToRoom(msg.room, "presence", { room: msg.room, username: client.username, action: "joined" });
        } else if (msg.type === "leave" && typeof msg.room === "string") {
          client.rooms.delete(msg.room);
        } else if (msg.type === "ping") {
          ws.send(JSON.stringify({ event: "pong", ts: Date.now() }));
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on("close", () => {
      hub.clients.delete(client);
    });
  });

  server.listen(port, hostname, () => {
    console.log(`> CASTRA ready on http://${hostname}:${port} (WebSockets at /api/ws)`);
  });
});
