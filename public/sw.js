// Service worker : garde une copie des fichiers de l'appli pour qu'elle s'ouvre sans réseau.
// (Les données, elles, sont gérées hors ligne par Firestore.)
// Changer CACHE à chaque modification importante de ce fichier.
const CACHE = "depenses-v4";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["/", "/manifest.webmanifest", "/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Supprimer les anciens caches
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Uniquement nos propres fichiers (pas Firebase, pas Google Fonts)
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // Page : réseau d'abord (pour avoir la dernière version), sinon la copie
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("/", copy));
          return response;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // JS, CSS, images : la copie d'abord (leurs noms changent à chaque build), sinon le réseau
  event.respondWith(
    caches.match(request).then((cached) =>
      cached ||
      fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
    )
  );
});
