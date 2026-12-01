// Service Worker desativado - limpa caches e se auto-destrói
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.map(key => caches.delete(key))))
      .then(() => self.clients.matchAll({ includeUncontrolled: true }))
      .then(clients => clients.forEach(client => client.postMessage({ type: 'SW_DISABLED' })))
      .then(() => self.registration.unregister())
  );
});
