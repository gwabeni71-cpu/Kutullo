const VERSION = "kutullo-v7";
const SHELL = ["./", "index.html", "styles.css", "app.js", "tabs.css", "ui-kit.js", "watch.js", "civic.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "kutullo-logo.jpg", "kutullo-mark.png", "bolo-mark.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Blog feeds and images: network first, fall back to cache (offline reading)
  if (url.hostname.endsWith("blogspot.com") || url.hostname.endsWith("googleusercontent.com")) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(VERSION + "-data").then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // App shell: cache first
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).catch(() => caches.match("index.html")))
    );
  }
});
