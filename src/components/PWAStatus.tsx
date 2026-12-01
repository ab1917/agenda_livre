import React from 'react';
import { usePWA } from '../hooks/usePWA';
import { PWAInstallButton } from './PWAInstallPrompt';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Smartphone, 
  Wifi, 
  WifiOff, 
  Download, 
  RefreshCw, 
  Trash2,
  CheckCircle,
  AlertCircle,
  Clock
} from 'lucide-react';

interface PWAStatusProps {
  className?: string;
  showDetails?: boolean;
}

export function PWAStatus({ className = '', showDetails = true }: PWAStatusProps) {
  const { 
    isInstallable, 
    isInstalled, 
    isOnline, 
    isUpdateAvailable, 
    isLoading,
    updatePWA,
    clearCache,
    checkForUpdates
  } = usePWA();

  const [isUpdating, setIsUpdating] = React.useState(false);
  const [isClearingCache, setIsClearingCache] = React.useState(false);
  const [isCheckingUpdates, setIsCheckingUpdates] = React.useState(false);

  const handleUpdate = async () => {
    setIsUpdating(true);
    try {
      await updatePWA();
    } catch (error) {
      console.error('Erro ao atualizar PWA:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    try {
      await clearCache();
      // Mostrar feedback de sucesso
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Erro ao limpar cache:', error);
    } finally {
      setIsClearingCache(false);
    }
  };

  const handleCheckUpdates = async () => {
    setIsCheckingUpdates(true);
    try {
      await checkForUpdates();
    } catch (error) {
      console.error('Erro ao verificar atualizações:', error);
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Smartphone className="w-5 h-5" />
            <span>Status do PWA</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 animate-spin" />
            <span className="text-sm text-muted-foreground">Carregando...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Smartphone className="w-5 h-5" />
          <span>Status do PWA</span>
        </CardTitle>
        <CardDescription>
          Progressive Web App - Funcionalidades avançadas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status Indicators */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-green-500" />
            ) : (
              <WifiOff className="w-4 h-4 text-red-500" />
            )}
            <span className="text-sm">
              {isOnline ? 'Online' : 'Offline'}
            </span>
            <Badge variant={isOnline ? 'default' : 'destructive'}>
              {isOnline ? 'Conectado' : 'Desconectado'}
            </Badge>
          </div>

          <div className="flex items-center space-x-2">
            {isInstalled ? (
              <CheckCircle className="w-4 h-4 text-green-500" />
            ) : (
              <Download className="w-4 h-4 text-blue-500" />
            )}
            <span className="text-sm">
              {isInstalled ? 'Instalado' : 'Não instalado'}
            </span>
            <Badge variant={isInstalled ? 'default' : 'secondary'}>
              {isInstalled ? 'PWA' : 'Web'}
            </Badge>
          </div>
        </div>

        {/* Update Available */}
        {isUpdateAvailable && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center space-x-2 mb-2">
              <AlertCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Atualização disponível
              </span>
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-300 mb-3">
              Uma nova versão do app está disponível. Atualize para obter as últimas funcionalidades.
            </p>
            <Button 
              size="sm" 
              onClick={handleUpdate}
              disabled={isUpdating}
              className="w-full"
            >
              {isUpdating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Atualizando...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Atualizar Agora
                </>
              )}
            </Button>
          </div>
        )}

        {/* Install Button */}
        {!isInstalled && isInstallable && (
          <div className="space-y-2">
            <PWAInstallButton 
              className="w-full"
              variant="outline"
            >
              <Download className="w-4 h-4 mr-2" />
              Instalar App
            </PWAInstallButton>
            <p className="text-xs text-muted-foreground text-center">
              Instale para acesso rápido e funcionalidades offline
            </p>
          </div>
        )}

        {/* Details */}
        {showDetails && (
          <div className="space-y-3 pt-3 border-t">
            <h4 className="text-sm font-medium">Funcionalidades PWA</h4>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Funciona offline</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Cache inteligente</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Notificações push</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Instalável no Windows</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Compatível Microsoft Store</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Ícone na tela inicial</span>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex space-x-2 pt-3 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCheckUpdates}
            disabled={isCheckingUpdates}
            className="flex-1"
          >
            {isCheckingUpdates ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Verificar
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearCache}
            disabled={isClearingCache}
            className="flex-1"
          >
            {isClearingCache ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4 mr-2" />
            )}
            Limpar Cache
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Componente compacto para usar em outros lugares
export function PWAStatusCompact({ className = '' }: { className?: string }) {
  const { isInstalled, isOnline, isUpdateAvailable } = usePWA();

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* Connection Status */}
      {isOnline ? (
        <Wifi className="w-4 h-4 text-green-500" />
      ) : (
        <WifiOff className="w-4 h-4 text-red-500" />
      )}
      
      {/* Install Status */}
      {isInstalled && (
        <Badge variant="outline" className="text-xs">
          PWA
        </Badge>
      )}
      
      {/* Update Available */}
      {isUpdateAvailable && (
        <Badge variant="destructive" className="text-xs">
          Atualização
        </Badge>
      )}
    </div>
  );
}