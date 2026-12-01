// Service Worker Otimizado - Estratégia Híbrida de Cache
// Versão baseada em package.json (não muda a cada build)
const APP_VERSION = '2.0.0';
const CACHE_NAME = `voceagenda-v${APP_VERSION}`;
const RUNTIME_CACHE = `voceagenda-runtime-v${APP_VERSION}`;

// Assets críticos para cache imediato
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/Logo_VoceAgenda.svg',
  '/Fivicon_VoceAgenda.svg'
];

// Instalação
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Ativação - limpar caches antigos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('voceagenda-') && key !== CACHE_NAME && key !== RUNTIME_CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch - Estratégia Híbrida
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  
  // Ignorar URLs externas
  if (url.origin !== location.origin) return;
  
  // Ignorar APIs
  if (url.pathname.includes('/api/') || 
      url.hostname.includes('supabase.co') ||
      url.hostname.includes('stripe.com') ||
      url.hostname.includes('mercadopago.com') ||
      url.hostname.includes('n8n.')) {
    return;
  }

  // Estratégia 1: Cache First para assets com hash (imutáveis)
  if (url.pathname.match(/\/assets\/.*-[a-f0-9]{8,}\.(js|css|woff2?|ttf|eot)$/)) {
    event.respondWith(
      caches.match(event.request)
        .then(cached => cached || fetch(event.request)
          .then(response => {
            if (response.status === 200) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
            }
            return response;
          })
        )
    );
    return;
  }

  // Estratégia 2: Stale-While-Revalidate para imagens
  if (url.pathname.match(/\.(svg|png|jpg|jpeg|gif|webp|ico)$/)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(cache =>
        cache.match(event.request).then(cached => {
          const fetchPromise = fetch(event.request).then(response => {
            if (response.status === 200) {
              cache.put(event.request, response.clone());
            }
            return response;
          });
          return cached || fetchPromise;
        })
      )
    );
    return;
  }

  // Estratégia 3: Network First para HTML e outros
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.status === 200 && url.pathname !== '/index.html') {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// Mensagens
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
  if (event.data === 'clearCache') {
    event.waitUntil(
      caches.keys().then(keys => 
        Promise.all(keys.map(key => caches.delete(key)))
      )
    );
  }
});
