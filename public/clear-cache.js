
// Script para desregistrar service worker problemático
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(function(registrations) {
    console.log('🔍 Service Workers encontrados:', registrations.length);
    
    for(let registration of registrations) {
      console.log('🗑️ Desregistrando service worker:', registration.scope);
      registration.unregister().then(function(success) {
        if (success) {
          console.log('✅ Service worker desregistrado com sucesso');
        } else {
          console.log('❌ Falha ao desregistrar service worker');
        }
      });
    }
  });
  
  // Limpar todos os caches
  if ('caches' in window) {
    caches.keys().then(function(cacheNames) {
      console.log('🔍 Caches encontrados:', cacheNames.length);
      
      return Promise.all(
        cacheNames.map(function(cacheName) {
          console.log('🗑️ Removendo cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
    }).then(function() {
      console.log('✅ Todos os caches removidos');
      alert('Cache limpo! Recarregue a página (Ctrl+Shift+R)');
    });
  }
}
