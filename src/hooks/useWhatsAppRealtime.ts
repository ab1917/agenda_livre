import { useEffect, useRef, useState, useCallback } from 'react';
import { whatsappRealtimeManager } from '@/utils/whatsappRealtimeManager';
import { WhatsAppConnectionData } from '@/utils/whatsappManager';
import { useToast } from '@/components/ui/use-toast';

/**
 * Interface para configurações do hook
 */
interface UseWhatsAppRealtimeConfig {
  instanceName?: string;
  professionalId?: string;
  autoConnect?: boolean;
  showToasts?: boolean;
  onConnectionUpdate?: (data: WhatsAppConnectionData) => void;
  onStatusChange?: (status: string, instanceName: string) => void;
  onQRCodeUpdate?: (qrCode: string, instanceName: string) => void;
  onPhoneConnected?: (phoneNumber: string, instanceName: string) => void;
}

/**
 * Hook personalizado para gerenciar conexões WhatsApp em tempo real
 */
export const useWhatsAppRealtime = (config: UseWhatsAppRealtimeConfig = {}) => {
  const {
    instanceName,
    professionalId,
    autoConnect = true,
    showToasts = true,
    onConnectionUpdate,
    onStatusChange,
    onQRCodeUpdate,
    onPhoneConnected
  } = config;

  const { toast } = useToast();
  const [isConnected, setIsConnected] = useState(false);
  const [connectionData, setConnectionData] = useState<WhatsAppConnectionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const initializationRef = useRef(false);

  /**
   * Inicializa o gerenciador de tempo real
   */
  const initialize = useCallback(async () => {
    if (initializationRef.current) return;
    
    try {
      initializationRef.current = true;
      await whatsappRealtimeManager.initialize();
      setIsInitialized(true);
      setError(null);
    } catch (err) {
      console.error('❌ Erro ao inicializar WhatsApp Realtime:', err);
      setError(err instanceof Error ? err.message : 'Erro na inicialização');
      initializationRef.current = false;
    }
  }, [professionalId]);

  /**
   * Conecta para receber atualizações de uma instância específica
   */
  const connectToInstance = useCallback((targetInstanceName: string) => {
    if (!isInitialized) {
      console.warn('⚠️ Gerenciador não inicializado');
      return;
    }

    console.log(`🔌 Conectando para receber atualizações de: ${targetInstanceName}`);

    whatsappRealtimeManager.subscribeToInstance(targetInstanceName, {
      onConnectionUpdate: (data) => {
        console.log('📡 Atualização de conexão recebida:', data);
        setConnectionData(data);
        setIsConnected(data.status === 'connected');
        onConnectionUpdate?.(data);
      },
      
      onStatusChange: (status, instance) => {
        console.log(`📱 Status mudou para ${status} na instância ${instance}`);
        
        if (showToasts) {
          const statusMessages = {
            'connected': 'WhatsApp conectado com sucesso! 🎉',
            'disconnected': 'WhatsApp desconectado',
            'qr_ready': 'QR Code pronto para escaneamento',
            'error': 'Erro na conexão WhatsApp'
          };
          
          const message = statusMessages[status as keyof typeof statusMessages] || `Status: ${status}`;
          
          toast({
            title: "Status WhatsApp",
            description: message,
            variant: status === 'error' ? 'destructive' : 'default'
          });
        }
        
        onStatusChange?.(status, instance);
      },
      
      onQRCodeUpdate: (qrCode, instance) => {
        console.log(`🔄 QR Code atualizado para ${instance}`);
        
        if (showToasts) {
          toast({
            title: "QR Code Atualizado",
            description: "Novo QR Code disponível para escaneamento"
          });
        }
        
        onQRCodeUpdate?.(qrCode, instance);
      },
      
      onPhoneConnected: (phoneNumber, instance) => {
        console.log(`📞 Telefone ${phoneNumber} conectado na instância ${instance}`);
        
        if (showToasts) {
          toast({
            title: "Telefone Conectado",
            description: `WhatsApp conectado: ${phoneNumber}`,
            variant: "default"
          });
        }
        
        onPhoneConnected?.(phoneNumber, instance);
      },
      
      onError: (errorMessage) => {
        console.error('❌ Erro no tempo real:', errorMessage);
        setError(errorMessage);
        
        if (showToasts) {
          toast({
            title: "Erro WhatsApp",
            description: errorMessage,
            variant: "destructive"
          });
        }
      }
    });

  }, [isInitialized, showToasts, toast, onConnectionUpdate, onStatusChange, onQRCodeUpdate, onPhoneConnected]);

  /**
   * Conecta para receber atualizações de todas as conexões de um profissional
   */
  const connectToAllConnections = useCallback((targetProfessionalId?: string) => {
    const professionalIdToUse = targetProfessionalId || professionalId;
    
    if (!isInitialized) {
      console.warn('⚠️ Gerenciador não inicializado');
      return;
    }

    if (!professionalIdToUse) {
      console.warn('⚠️ Professional ID não fornecido');
      return;
    }

    console.log(`🔌 Conectando para todas as conexões do profissional: ${professionalIdToUse}`);

    whatsappRealtimeManager.subscribeToAllConnections(professionalIdToUse, {
      onConnectionUpdate: (data) => {
        console.log('📡 Atualização geral de conexão recebida:', data);
        setConnectionData(data);
        setIsConnected(data.status === 'connected');
        onConnectionUpdate?.(data);
      },
      
      onStatusChange: (status, instance) => {
        console.log(`📱 Status geral mudou para ${status} na instância ${instance}`);
        onStatusChange?.(status, instance);
      },
      
      onQRCodeUpdate: (qrCode, instance) => {
        console.log(`🔄 QR Code geral atualizado para ${instance}`);
        onQRCodeUpdate?.(qrCode, instance);
      },
      
      onPhoneConnected: (phoneNumber, instance) => {
        console.log(`📞 Telefone geral ${phoneNumber} conectado na instância ${instance}`);
        onPhoneConnected?.(phoneNumber, instance);
      },
      
      onError: (errorMessage) => {
        console.error('❌ Erro geral no tempo real:', errorMessage);
        setError(errorMessage);
      }
    });

  }, [isInitialized, professionalId, onConnectionUpdate, onStatusChange, onQRCodeUpdate, onPhoneConnected]);

  /**
   * Desconecta de uma instância específica
   */
  const disconnectFromInstance = useCallback((targetInstanceName: string) => {
    console.log(`🔌 Desconectando de: ${targetInstanceName}`);
    whatsappRealtimeManager.unsubscribeFromInstance(targetInstanceName);
  }, []);

  /**
   * Desconecta de todas as conexões de um profissional
   */
  const disconnectFromAllConnections = useCallback((targetProfessionalId?: string) => {
    const professionalIdToUse = targetProfessionalId || professionalId;
    
    if (!professionalIdToUse) {
      console.warn('⚠️ Professional ID não fornecido para desconexão');
      return;
    }
    
    console.log(`🔌 Desconectando de todas as conexões do profissional: ${professionalIdToUse}`);
    whatsappRealtimeManager.unsubscribeFromAllConnections(professionalIdToUse);
  }, []);

  /**
   * Obtém estatísticas das conexões
   */
  const getStats = useCallback(() => {
    return whatsappRealtimeManager.getSubscriptionStats();
  }, []);

  /**
   * Verifica se está conectado a uma instância
   */
  const isSubscribedToInstance = useCallback((targetInstanceName: string) => {
    return whatsappRealtimeManager.isSubscribedToInstance(targetInstanceName);
  }, []);

  /**
   * Limpa todas as conexões
   */
  const cleanup = useCallback(() => {
    console.log('🧹 Limpando conexões WhatsApp Realtime...');
    whatsappRealtimeManager.cleanup();
    setIsConnected(false);
    setConnectionData(null);
    setError(null);
    setIsInitialized(false);
    initializationRef.current = false;
  }, []);

  // Inicialização automática
  useEffect(() => {
    if (autoConnect) {
      initialize();
    }
  }, [autoConnect, initialize]);

  // Conexão automática baseada na configuração
  useEffect(() => {
    if (!isInitialized) return;

    if (instanceName) {
      connectToInstance(instanceName);
      return () => disconnectFromInstance(instanceName);
    } else if (professionalId) {
      connectToAllConnections();
      return () => disconnectFromAllConnections();
    }
  }, [isInitialized, instanceName, professionalId, connectToInstance, connectToAllConnections, disconnectFromInstance, disconnectFromAllConnections]);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      if (instanceName) {
        disconnectFromInstance(instanceName);
      } else if (professionalId) {
        disconnectFromAllConnections();
      }
    };
  }, [instanceName, professionalId, disconnectFromInstance, disconnectFromAllConnections]);

  return {
    // Estados
    isConnected,
    connectionData,
    error,
    isInitialized,
    
    // Métodos
    initialize,
    connectToInstance,
    connectToAllConnections,
    disconnectFromInstance,
    disconnectFromAllConnections,
    cleanup,
    getStats,
    isSubscribedToInstance,
    
    // Utilitários
    clearError: () => setError(null)
  };
};

export default useWhatsAppRealtime;