import React, { useState, useEffect } from 'react';
import { usePWA } from '../hooks/usePWA';

interface PWAInstallPromptProps {
  className?: string;
  showOnlyWhenInstallable?: boolean;
  autoShow?: boolean;
  position?: 'top' | 'bottom' | 'center';
}

export function PWAInstallPrompt({ 
  className = '',
  showOnlyWhenInstallable = true,
  autoShow = true,
  position = 'bottom'
}: PWAInstallPromptProps) {
  const { isInstallable, isInstalled, installPWA, isOnline } = usePWA();
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  // Verificar se deve mostrar o prompt
  useEffect(() => {
    if (!autoShow) return;
    
    const dismissed = localStorage.getItem('pwa-install-dismissed');
    if (dismissed) {
      setIsDismissed(true);
      return;
    }

    if (isInstallable && !isInstalled && !isDismissed) {
      // Mostrar após um pequeno delay
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [isInstallable, isInstalled, isDismissed, autoShow]);

  const handleInstall = async () => {
    setIsInstalling(true);
    try {
      const success = await installPWA();
      if (success) {
        setIsVisible(false);
      }
    } catch (error) {
      console.error('Erro ao instalar PWA:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
    localStorage.setItem('pwa-install-dismissed', 'true');
  };

  const handleRemindLater = () => {
    setIsVisible(false);
    // Lembrar novamente em 24 horas
    const tomorrow = new Date();
    tomorrow.setHours(tomorrow.getHours() + 24);
    localStorage.setItem('pwa-install-remind', tomorrow.toISOString());
  };

  // Não mostrar se não for instalável e showOnlyWhenInstallable for true
  if (showOnlyWhenInstallable && !isInstallable) {
    return null;
  }

  // Não mostrar se já estiver instalado
  if (isInstalled) {
    return null;
  }

  // Não mostrar se foi dispensado
  if (isDismissed && !isVisible) {
    return null;
  }

  const positionClasses = {
    top: 'top-4 left-4 right-4',
    bottom: 'bottom-4 left-4 right-4',
    center: 'top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2'
  };

  return (
    <>
      {/* Overlay */}
      {isVisible && position === 'center' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={handleDismiss} />
      )}
      
      {/* Install Prompt */}
      <div
        className={`
          fixed z-50 transition-all duration-300 ease-in-out
          ${positionClasses[position]}
          ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full pointer-events-none'}
          ${className}
        `}
      >
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 max-w-sm mx-auto">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                  Instalar Você Agenda
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Acesso rápido e offline
                </p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
              Instale o app para ter acesso rápido, notificações e funcionar offline.
            </p>
            
            {/* Features */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Funciona offline</span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Notificações push</span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Acesso rápido</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-2">
            <button
              onClick={handleInstall}
              disabled={isInstalling || !isOnline}
              className="
                flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 
                text-white text-sm font-medium py-2 px-3 rounded-md 
                transition-colors duration-200 flex items-center justify-center
              "
            >
              {isInstalling ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Instalando...
                </>
              ) : (
                'Instalar'
              )}
            </button>
            
            <button
              onClick={handleRemindLater}
              className="
                px-3 py-2 text-sm text-gray-600 dark:text-gray-400 
                hover:text-gray-800 dark:hover:text-gray-200 transition-colors
              "
            >
              Depois
            </button>
          </div>

          {/* Offline indicator */}
          {!isOnline && (
            <div className="mt-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-md">
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span className="text-xs text-yellow-700 dark:text-yellow-300">
                  Conecte-se à internet para instalar
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// Componente simples para botão de instalação
export function PWAInstallButton({ 
  children = 'Instalar App',
  className = '',
  variant = 'primary'
}: {
  children?: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline';
}) {
  const { isInstallable, isInstalled, installPWA } = usePWA();
  const [isInstalling, setIsInstalling] = useState(false);

  if (!isInstallable || isInstalled) {
    return null;
  }

  const handleInstall = async () => {
    setIsInstalling(true);
    try {
      await installPWA();
    } catch (error) {
      console.error('Erro ao instalar PWA:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-gray-600 hover:bg-gray-700 text-white',
    outline: 'border border-blue-600 text-blue-600 hover:bg-blue-50'
  };

  return (
    <button
      onClick={handleInstall}
      disabled={isInstalling}
      className={`
        px-4 py-2 rounded-md font-medium transition-colors duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        flex items-center space-x-2
        ${variants[variant]}
        ${className}
      `}
    >
      {isInstalling ? (
        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      )}
      <span>{children}</span>
    </button>
  );
}