import { SB_URL, SB_KEY } from "./api.js";

// Broadcast only invalidates a snapshot. All menu data still goes through je_get.
export function listen(key, onChange, onStatus) {
  let client,
    channel,
    ready = false,
    closed = false;
  async function start() {
    const { RealtimeClient } = await import("./assets/realtime.js");
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode("judith-eats:v1:" + key),
    );
    if (closed) return;
    const topic = Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    client = new RealtimeClient(
      SB_URL.replace("https:", "wss:") + "/realtime/v1",
      { params: { apikey: SB_KEY } },
    );
    channel = client.channel("menu-" + topic);
    channel
      .on("broadcast", { event: "changed" }, () => {
        if (!closed) onChange();
      })
      .subscribe((state) => {
        if (closed) return;
        ready = state === "SUBSCRIBED";
        onStatus(ready);
        if (ready) onChange();
      });
  }
  start().catch(() => {
    if (!closed) onStatus(false);
  });
  return {
    notify() {
      if (ready)
        channel
          .send({ type: "broadcast", event: "changed", payload: {} })
          .catch(() => {});
    },
    close() {
      closed = true;
      client?.disconnect();
    },
  };
}
