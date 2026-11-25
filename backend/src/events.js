// Real-time channel (Server-Sent Events). Every browser keeps one open connection to /api/events and the server pushes
// "asset:created" / "asset:deleted" the moment a record is written - whether it came from the web form or an automated system.
// (SSE needs no extra library and works over plain HTTP on the LAN.)
const clients = new Set();

export function sseHandler(req, res) {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  res.flushHeaders();
  res.write("retry: 3000\n\n");
  clients.add(res);
  req.on("close", () => clients.delete(res));
}

export function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of clients) c.write(msg);
}

export const liveClients = () => clients.size;
setInterval(() => { for (const c of clients) c.write(": ping\n\n"); }, 25000).unref();
