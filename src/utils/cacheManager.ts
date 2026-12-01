/**
 * Gerenciador de Cache da Aplicação
 * Fornece funções para limpar cache e forçar atualização
 */

export class CacheManager {
  /**
   * Registra o Service Worker
   */
  static async registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/'
        });
        
        console.log('Service Worker registrado:', registration.scope);
        
        // Verificar atualizações a cada 1 hora
        setInterval(() => {
          registration.update();
        }, 60 * 60 * 1000);
        
        return registration;
      } catch (error) {
        console.error('Erro ao registrar Service Worker:', error);
        return null;
      }
    }
    return null;
  }

  /**
   * Limpa todo o cache da aplicação
   */
  static async clearAllCache(): Promise<void> {
    try {
      // Limpar Cache API
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(
          cacheNames.map(cacheName => caches.delete(cacheName))
        );
        console.log('Cache API limpo');
      }

      // Limpar localStorage
      localStorage.clear();
      console.log('localStorage limpo');

      // Limpar sessionStorage
      sessionStorage.clear();
      console.log('sessionStorage limpo');

      // Desregistrar Service Workers
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          registrations.map(registration => registration.unregister())
        );
        console.log('Service Workers desregistrados');
      }

      console.log('✅ Cache completamente limpo!');
    } catch (error) {
      console.error('Erro ao limpar cache:', error);
      throw error;
    }
  }

  /**
   * Limpa apenas o cache de assets (mantém dados do usuário)
   */
  static async clearAssetsCache(): Promise<void> {
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(
          cacheNames.map(cacheName => caches.delete(cacheName))
        );
        console.log('✅ Cache de assets limpo!');
      }
    } catch (error) {
      console.error('Erro ao limpar cache de assets:', error);
      throw error;
    }
  }

  /**
   * Força atualização da aplicação
   */
  static async forceUpdate(): Promise<void> {
    try {
      await this.clearAllCache();
      
      // Recarregar a página sem cache
      window.location.reload();
    } catch (error) {
      console.error('Erro ao forçar atualização:', error);
      throw error;
    }
  }

  /**
   * Verifica se há uma nova versão disponível
   */
  static async checkForUpdates(): Promise<boolean> {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.update();
          return !!registration.waiting;
        }
      } catch (error) {
        console.error('Erro ao verificar atualizações:', error);
      }
    }
    return false;
  }

  /**
   * Ativa a nova versão do Service Worker
   */
  static async activateUpdate(): Promise<void> {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration?.waiting) {
        registration.waiting.postMessage('skipWaiting');
        // Recarregar após ativação
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          window.location.reload();
        });
      }
    }
  }

  /**
   * Obtém informações sobre o cache
   */
  static async getCacheInfo(): Promise<{
    cacheNames: string[];
    totalSize: number;
    itemCount: number;
  }> {
    const info = {
      cacheNames: [] as string[],
      totalSize: 0,
      itemCount: 0
    };

    try {
      if ('caches' in window) {
        info.cacheNames = await caches.keys();
        
        for (const cacheName of info.cacheNames) {
          const cache = await caches.open(cacheName);
          const keys = await cache.keys();
          info.itemCount += keys.length;
        }
      }

      // Estimar tamanho do localStorage
      if (localStorage) {
        const localStorageSize = new Blob(Object.values(localStorage)).size;
        info.totalSize += localStorageSize;
      }
    } catch (error) {
      console.error('Erro ao obter informações do cache:', error);
    }

    return info;
  }
}

// PWA desativado - service worker não é registrado
