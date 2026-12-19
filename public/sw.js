// Service worker : garde une copie des fichiers de l'appli pour qu'elle s'ouvre sans réseau.
// (Les données, elles, sont gérées hors ligne par Firestore.)
// Changer CACHE à chaque modification importante de ce fichier.
const CACHE = "depenses-v8";

// Police (Google Fonts) : gardée elle aussi, pour que l'appli soit identique hors ligne
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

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
  if (request.method !== "GET") return;

  // Police : la copie d'abord, sinon le réseau. Les réponses de Google Fonts peuvent être
  // "opaques" (statut illisible) : on les garde quand même, elles ne changent jamais.
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(request).then((cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok || response.type === "opaque") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
      )
    );
    return;
  }

  // Sinon, uniquement nos propres fichiers (pas Firebase, pas les taux de change)
  if (url.origin !== self.location.origin) return;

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

// Rappel du soir : la notification envoyée par la tâche de 20 h (api/daily-reminder.js)
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || "Volako", {
      body: payload.body || "N'oublie pas d'enregistrer les opérations d'aujourd'hui.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "daily-reminder", // une seule notification à la fois, la nouvelle remplace l'ancienne
      data: { url: payload.url || "/" },
    })
  );
});

// Toucher la notification ouvre l'appli (ou la remet au premier plan si elle est déjà ouverte)
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      return open ? open.focus() : self.clients.openWindow(url);
    })
  );
});
