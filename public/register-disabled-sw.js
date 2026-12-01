
// Script para registrar o service worker desabilitado
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // Primeiro, desregistrar todos os service workers existentes
      const registrations = await navigator.serviceWorker.getRegistrations();
      console.log('🔍 Desregistrando', registrations.length, 'service workers existentes...');
      
      for (const registration of registrations) {
        await registration.unregister();
        console.log('🗑️ Service worker desregistrado:', registration.scope);
      }
      
      // Aguardar um pouco
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Registrar o novo service worker desabilitado
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('✅ Service worker desabilitado registrado:', registration.scope);
      
      // Forçar ativação imediata
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      
    } catch (error) {
      console.error('❌ Erro ao registrar service worker desabilitado:', error);
    }
  });
}
