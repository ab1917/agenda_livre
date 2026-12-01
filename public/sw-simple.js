
// Service Worker SIMPLIFICADO para Agenda Livre
const CACHE_NAME = 'agenda-livre-simple-v1.0.0';

// Apenas recursos estáticos básicos
const STATIC_FILES = [
  '/',
  '/manifest.json',
  '/favicon.ico'
];

// Instalar
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando service worker simplificado...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

// Ativar
self.addEventListener('activate', (event) => {
  console.log('[SW] Ativando service worker simplificado...');
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch - MUITO SIMPLES
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // NÃO interceptar NADA que possa causar problemas
  if (
    // Supabase (CRÍTICO)
    url.hostname.includes('supabase.co') ||
    // APIs
    url.pathname.includes('/api/') ||
    url.pathname.includes('/rpc/') ||
    url.pathname.includes('/rest/') ||
    // Desenvolvimento
    url.hostname.includes('localhost') ||
    url.pathname.includes('/@') ||
    url.pathname.includes('node_modules') ||
    // Outros
    url.hostname.includes('stripe.com') ||
    url.hostname.includes('evolution-api')
  ) {
    // Deixar passar sem interceptar
    return;
  }
  
  // Apenas para recursos estáticos muito básicos
  if (event.request.destination === 'image') {
    event.respondWith(
      caches.match(event.request)
        .then(response => response || fetch(event.request))
    );
  }
});
