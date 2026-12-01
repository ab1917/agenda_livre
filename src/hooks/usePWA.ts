import { useState, useEffect, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface PWAState {
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  isUpdateAvailable: boolean;
  isLoading: boolean;
}

interface PWAActions {
  installPWA: () => Promise<boolean>;
  updatePWA: () => Promise<void>;
  clearCache: () => Promise<void>;
  checkForUpdates: () => Promise<void>;
}

export function usePWA(): PWAState & PWAActions {
  const [state, setState] = useState<PWAState>({
    isInstallable: false,
    isInstalled: false,
    isOnline: navigator.onLine,
    isUpdateAvailable: false,
    isLoading: true
  });

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  // Verificar se é PWA instalado
  const checkIfInstalled = useCallback(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isIOSStandalone = (window.navigator as any).standalone === true;
    const isInstalled = isStandalone || isIOSStandalone;
    
    setState(prev => ({ ...prev, isInstalled }));
    return isInstalled;
  }, []);

  // Registrar Service Worker
  const registerServiceWorker = useCallback(async () => {
    if (!('serviceWorker' in navigator)) {
      console.warn('[PWA] Service Worker não suportado');
      setState(prev => ({ ...prev, isLoading: false }));
      return;
    }

    // Não registrar ServiceWorker em desenvolvimento
    if (import.meta.env.DEV || window.location.hostname === 'localhost') {
      console.log('[PWA] ServiceWorker desabilitado em desenvolvimento');
      setState(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      const reg = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });
      
      console.log('[PWA] Service Worker registrado:', reg.scope);
      setRegistration(reg);

      // Verificar atualizações
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setState(prev => ({ ...prev, isUpdateAvailable: true }));
            }
          });
        }
      });

      // Service Worker ativo
      if (reg.active) {
        console.log('[PWA] Service Worker ativo');
      }

      setState(prev => ({ ...prev, isLoading: false }));
    } catch (error) {
      console.error('[PWA] Erro ao registrar Service Worker:', error);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  // Instalar PWA
  const installPWA = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) {
      console.warn('[PWA] Prompt de instalação não disponível');
      return false;
    }

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      
      if (choiceResult.outcome === 'accepted') {
        console.log('[PWA] Usuário aceitou a instalação');
        setDeferredPrompt(null);
        setState(prev => ({ ...prev, isInstallable: false, isInstalled: true }));
        return true;
      } else {
        console.log('[PWA] Usuário rejeitou a instalação');
        return false;
      }
    } catch (error) {
      console.error('[PWA] Erro ao instalar:', error);
      return false;
    }
  }, [deferredPrompt]);

  // Atualizar PWA
  const updatePWA = useCallback(async (): Promise<void> => {
    if (!registration || !registration.waiting) {
      console.warn('[PWA] Nenhuma atualização disponível');
      return;
    }

    try {
      // Enviar mensagem para o service worker
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      
      // Recarregar a página após a atualização
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
      
      setState(prev => ({ ...prev, isUpdateAvailable: false }));
    } catch (error) {
      console.error('[PWA] Erro ao atualizar:', error);
    }
  }, [registration]);

  // Limpar cache
  const clearCache = useCallback(async (): Promise<void> => {
    if (!registration) {
      console.warn('[PWA] Service Worker não registrado');
      return;
    }

    try {
      // Enviar mensagem para limpar cache
      const messageChannel = new MessageChannel();
      
      const promise = new Promise<void>((resolve, reject) => {
        messageChannel.port1.onmessage = (event) => {
          if (event.data.success) {
            console.log('[PWA] Cache limpo com sucesso');
            resolve();
          } else {
            reject(new Error('Falha ao limpar cache'));
          }
        };
        
        setTimeout(() => reject(new Error('Timeout ao limpar cache')), 5000);
      });

      registration.active?.postMessage(
        { type: 'CLEAR_CACHE' },
        [messageChannel.port2]
      );
      
      await promise;
    } catch (error) {
      console.error('[PWA] Erro ao limpar cache:', error);
      throw error;
    }
  }, [registration]);

  // Verificar atualizações
  const checkForUpdates = useCallback(async (): Promise<void> => {
    if (!registration) {
      console.warn('[PWA] Service Worker não registrado');
      return;
    }

    try {
      await registration.update();
      console.log('[PWA] Verificação de atualização concluída');
    } catch (error) {
      console.error('[PWA] Erro ao verificar atualizações:', error);
    }
  }, [registration]);

  // Efeitos
  useEffect(() => {
    // Verificar se já está instalado
    checkIfInstalled();
    
    // Registrar Service Worker
    registerServiceWorker();

    // Event listeners
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const event = e as BeforeInstallPromptEvent;
      setDeferredPrompt(event);
      setState(prev => ({ ...prev, isInstallable: true }));
      console.log('[PWA] Prompt de instalação capturado');
    };

    const handleAppInstalled = () => {
      console.log('[PWA] App instalado');
      setDeferredPrompt(null);
      setState(prev => ({ ...prev, isInstallable: false, isInstalled: true }));
    };

    const handleOnline = () => {
      setState(prev => ({ ...prev, isOnline: true }));
    };

    const handleOffline = () => {
      setState(prev => ({ ...prev, isOnline: false }));
    };

    // Adicionar event listeners
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Verificar mudanças no display mode
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = () => {
      checkIfInstalled();
    };
    
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleDisplayModeChange);
    } else {
      // Fallback para navegadores mais antigos
      mediaQuery.addListener(handleDisplayModeChange);
    }

    // Cleanup
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleDisplayModeChange);
      } else {
        mediaQuery.removeListener(handleDisplayModeChange);
      }
    };
  }, [checkIfInstalled, registerServiceWorker]);

  return {
    ...state,
    installPWA,
    updatePWA,
    clearCache,
    checkForUpdates
  };
}