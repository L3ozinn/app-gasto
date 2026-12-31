const C = "gastos-v6";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(C)
      .then((c) =>
        c.addAll([
          "./",
          "index.html",
          "style.css",
          "app.js",
          "manifest.json",
          "icone.png",
        ]),
      ),
  ),
);
// tenta a internet primeiro; sem conexão, usa a cópia salva
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).pathname === "/nota") return; // nota nunca vem do cache
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((r) => {
        if (r.ok) {
          const copia = r.clone();
          caches.open(C).then((c) => c.put(e.request, copia));
        }
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
});
