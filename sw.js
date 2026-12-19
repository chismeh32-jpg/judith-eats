// Cache public files only. Never persist invitation URLs, RPCs or household data.
const base = new URL(self.registration.scope);
const prefix = "judith-eats-" + base.pathname + "-";
const version = prefix + "v8";
const files = [
  "index.html",
  "manifest.webmanifest",
  "style.css",
  "app.js",
  "planning.mjs",
  "catalog.mjs",
  "poke.mjs",
  "bowl-ui.js",
  "api.js",
  "install.js",
  "live.js",
  "menu.mjs",
  "recipes.mjs",
  "assets/icons.svg",
  "assets/mara.svg",
  "assets/mara-180.png",
  "assets/mara-192.png",
  "assets/mara-512.png",
  "assets/mara-maskable.png",
  "assets/dm-sans-latin-wght-normal.woff2",
  "assets/fraunces-latin-wght-normal.woff2",
  "assets/caveat-latin-700-normal.woff2",
  "img/domicilio.jpg",
];
const urls = new Set(files.map((path) => new URL(path, base).href));
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(
          files.map(
            (path) => new Request(new URL(path, base), { cache: "reload" }),
          ),
        ),
      ),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== base.origin ||
    !url.pathname.startsWith(base.pathname)
  )
    return;
  const path = url.pathname.slice(base.pathname.length);
  const page =
    request.mode === "navigate" && (path === "" || path === "index.html");
  const photo = /^img\/[a-z]+\.jpg$/.test(path);
  if (["?v=3", "?v=8"].includes(url.search)) url.search = "";
  if (!page && (url.search || (!urls.has(url.href) && !photo))) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const key = page ? new URL("index.html", base).href : url.href;
      const cached = await cache.match(key);
      if (photo && cached) return cached;
      try {
        const result = await fetch(request);
        if (result.ok && !result.redirected && !new URL(request.url).search)
          await cache.put(key, result.clone()).catch(() => {});
        if (result.status >= 500 && cached) return cached;
        return result;
      } catch {
        return (
          cached ||
          (photo
            ? await cache.match(new URL("assets/mara.svg", base))
            : Response.error())
        );
      }
    })(),
  );
});

// Avisos push: el contenido lo genera la función je-notify.
self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {}
  event.waitUntil(
    self.registration.showNotification(
      String(d.title || "JudEat").slice(0, 60),
      {
        body: String(d.body || "Hay cambios en el menú").slice(0, 160),
        icon: new URL("assets/mara-192.png", base).href,
        badge: new URL("assets/mara-192.png", base).href,
        tag: "judeat",
        renotify: true,
      },
    ),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      for (const c of await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      }))
        if (c.url.startsWith(base.href)) return c.focus();
      return self.clients.openWindow(new URL("./#week", base).href);
    })(),
  );
});
