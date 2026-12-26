// Live updates. Every order and every desk has a room; an open page sits in one and hears "changed", nothing more, and
// then asks the server as usual. So a socket never carries anything that its listener may not see.
import { DurableObject } from "cloudflare:workers";
import { Refusal } from "../rules/refusal.js";

const SEATS = 200; // in one room

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Answered without waking the room: a page can tell that its line is alive.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  fetch() {
    if (this.ctx.getWebSockets().length >= SEATS) return new Response(null, { status: 503 });
    const { 0: page, 1: here } = new WebSocketPair();
    this.ctx.acceptWebSocket(here); // the room sleeps while nothing happens
    return new Response(null, { status: 101, webSocket: page });
  }
  tell() {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send("changed");
      } catch {} // it is just leaving
    }
  }
  webSocketMessage(socket) {
    socket.close(1008, "listen only");
  }
  // The page left: answered, so that its seat is free at once.
  webSocketClose(socket) {
    socket.close();
  }
}

export function createLive(rooms) {
  const room = (name) => rooms.get(rooms.idFromName(name));
  return {
    // A page that misses this asks again by itself, so a failure here does not undo what was saved.
    async changed({ id, desk }) {
      const told = await Promise.allSettled([room(`order:${id}`).tell(), room(`desk:${desk}`).tell()]);
      for (const { reason } of told) if (reason) console.error("live", reason);
    },
    join(name, request) {
      if (request.headers.get("upgrade") !== "websocket") throw new Refusal("invalid", "websocket only");
      return room(name).fetch(request);
    },
  };
}
