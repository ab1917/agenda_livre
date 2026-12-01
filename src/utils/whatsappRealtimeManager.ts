import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';
import { WhatsAppConnectionData } from './whatsappManager';

/**
 * Interface para callbacks de eventos em tempo real
 */
interface RealtimeCallbacks {
  onConnectionUpdate?: (data: WhatsAppConnectionData) => void;
  onStatusChange?: (status: string, instanceName: string) => void;
  onQRCodeUpdate?: (qrCode: string, instanceName: string) => void;
  onPhoneConnected?: (phoneNumber: string, instanceName: string) => void;
  onError?: (error: string) => void;
}

/**
 * Gerenciador de comunicação em tempo real para WhatsApp
 * Substitui o polling manual por Supabase Realtime
 */
export class WhatsAppRealtimeManager {
  private static instance: WhatsAppRealtimeManager;
  private channels: Map<string, RealtimeChannel> = new Map();
  private callbacks: Map<string, RealtimeCallbacks> = new Map();
  private isInitialized = false;

  private constructor() {}

  /**
   * Singleton pattern para garantir uma única instância
   */
  static getInstance(): WhatsAppRealtimeManager {
    if (!WhatsAppRealtimeManager.instance) {
      WhatsAppRealtimeManager.instance = new WhatsAppRealtimeManager();
    }
    return WhatsAppRealtimeManager.instance;
  }

  /**
   * Inicializa o gerenciador de tempo real
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('🔄 WhatsApp Realtime Manager já inicializado');
      return;
    }

    try {
      console.log('🚀 Inicializando WhatsApp Realtime Manager...');
      this.isInitialized = true;
      console.log('✅ WhatsApp Realtime Manager inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar WhatsApp Realtime Manager:', error);
      this.isInitialized = false;
      throw error;
    }
  }

  /**
   * Subscreve para mudanças em uma instância específica
   */
  subscribeToInstance(
    instanceName: string,
    callbacks: RealtimeCallbacks
  ): void {
    try {
      // Remover subscription anterior se existir
      this.unsubscribeFromInstance(instanceName);

      console.log(`🔔 Subscrevendo para mudanças na instância: ${instanceName}`);

      // Criar canal para a instância específica
      const channel = supabase
        .channel(`whatsapp_connection_${instanceName}`)
        .on(
          'postgres_changes',
          {
            event: '*', // Escutar INSERT, UPDATE, DELETE
            schema: 'public',
            table: 'whatsapp_connection',
            filter: `instance_name=eq.${instanceName}`
          },
          (payload) => {
            console.log('📡 Mudança detectada na conexão WhatsApp:', payload);
            this.handleConnectionChange(payload, callbacks);
          }
        )
        .subscribe((status) => {
          console.log(`📡 Status da subscription para ${instanceName}:`, status);
          
          if (status === 'SUBSCRIBED') {
            console.log(`✅ Subscrito com sucesso para ${instanceName}`);
          } else if (status === 'CHANNEL_ERROR') {
            console.error(`❌ Erro no canal para ${instanceName}`);
            callbacks.onError?.('Erro na conexão em tempo real');
          }
        });

      // Armazenar canal e callbacks
      this.channels.set(instanceName, channel);
      this.callbacks.set(instanceName, callbacks);

    } catch (error) {
      console.error(`❌ Erro ao subscrever para ${instanceName}:`, error);
      callbacks.onError?.(error instanceof Error ? error.message : 'Erro desconhecido');
    }
  }

  /**
   * Remove subscription de uma instância
   */
  unsubscribeFromInstance(instanceName: string): void {
    const channel = this.channels.get(instanceName);
    
    if (channel) {
      console.log(`🔕 Removendo subscription para: ${instanceName}`);
      supabase.removeChannel(channel);
      this.channels.delete(instanceName);
      this.callbacks.delete(instanceName);
    }
  }

  /**
   * Subscreve para mudanças em todas as conexões de um profissional
   */
  subscribeToAllConnections(
    professionalId: string,
    callbacks: RealtimeCallbacks
  ): void {
    try {
      const channelName = `whatsapp_all_${professionalId}`;
      
      // Remover subscription anterior se existir
      this.unsubscribeFromAllConnections(professionalId);

      console.log(`🔔 Subscrevendo para todas as conexões do profissional: ${professionalId}`);

      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'whatsapp_connection',
            filter: `professional_id=eq.${professionalId}`
          },
          (payload) => {
            console.log('📡 Mudança detectada em conexão do profissional:', payload);
            this.handleConnectionChange(payload, callbacks);
          }
        )
        .subscribe((status) => {
          console.log(`📡 Status da subscription geral para ${professionalId}:`, status);
        });

      this.channels.set(channelName, channel);
      this.callbacks.set(channelName, callbacks);

    } catch (error) {
      console.error(`❌ Erro ao subscrever para profissional ${professionalId}:`, error);
      callbacks.onError?.(error instanceof Error ? error.message : 'Erro desconhecido');
    }
  }

  /**
   * Remove subscription de todas as conexões de um profissional
   */
  unsubscribeFromAllConnections(professionalId: string): void {
    const channelName = `whatsapp_all_${professionalId}`;
    const channel = this.channels.get(channelName);
    
    if (channel) {
      console.log(`🔕 Removendo subscription geral para: ${professionalId}`);
      supabase.removeChannel(channel);
      this.channels.delete(channelName);
      this.callbacks.delete(channelName);
    }
  }

  /**
   * Processa mudanças na conexão WhatsApp
   */
  private handleConnectionChange(
    payload: any,
    callbacks: RealtimeCallbacks
  ): void {
    try {
      const { eventType, new: newRecord, old: oldRecord } = payload;
      
      console.log(`🔄 Processando evento: ${eventType}`);
      console.log('📊 Dados novos:', newRecord);
      console.log('📊 Dados antigos:', oldRecord);

      if (eventType === 'INSERT' || eventType === 'UPDATE') {
        const connectionData: WhatsAppConnectionData = {
          instanceName: newRecord.instance_name,
          status: newRecord.status,
          qrCode: newRecord.qr_code,
          phoneNumber: newRecord.phone_number,
          lastConnectedAt: newRecord.last_connected_at,
          errorMessage: newRecord.error_message,
          connectionDetails: {
            isOnline: newRecord.phone_connected || false
          }
        };

        // Callback geral de atualização
        callbacks.onConnectionUpdate?.(connectionData);

        // Callbacks específicos baseados nas mudanças
        if (oldRecord && newRecord.status !== oldRecord.status) {
          console.log(`📱 Status mudou: ${oldRecord.status} → ${newRecord.status}`);
          callbacks.onStatusChange?.(newRecord.status, newRecord.instance_name);
        }

        if (oldRecord && newRecord.qr_code !== oldRecord.qr_code && newRecord.qr_code) {
          console.log('🔄 QR Code atualizado');
          callbacks.onQRCodeUpdate?.(newRecord.qr_code, newRecord.instance_name);
        }

        if (oldRecord && newRecord.phone_number !== oldRecord.phone_number && newRecord.phone_number) {
          console.log(`📞 Telefone conectado: ${newRecord.phone_number}`);
          callbacks.onPhoneConnected?.(newRecord.phone_number, newRecord.instance_name);
        }

        // Detectar quando a conexão foi estabelecida
        if (newRecord.status === 'connected' && oldRecord?.status !== 'connected') {
          console.log('🎉 WhatsApp conectado com sucesso!');
        }
      }

    } catch (error) {
      console.error('❌ Erro ao processar mudança na conexão:', error);
      callbacks.onError?.(error instanceof Error ? error.message : 'Erro ao processar mudança');
    }
  }

  /**
   * Remove todas as subscriptions
   */
  cleanup(): void {
    console.log('🧹 Limpando todas as subscriptions WhatsApp...');
    
    for (const [channelName, channel] of this.channels) {
      console.log(`🔕 Removendo canal: ${channelName}`);
      supabase.removeChannel(channel);
    }
    
    this.channels.clear();
    this.callbacks.clear();
    this.isInitialized = false;
    
    console.log('✅ Cleanup concluído');
  }

  /**
   * Verifica se está subscrito para uma instância
   */
  isSubscribedToInstance(instanceName: string): boolean {
    return this.channels.has(instanceName);
  }

  /**
   * Obtém estatísticas das subscriptions ativas
   */
  getSubscriptionStats(): {
    totalChannels: number;
    activeChannels: string[];
    isInitialized: boolean;
  } {
    return {
      totalChannels: this.channels.size,
      activeChannels: Array.from(this.channels.keys()),
      isInitialized: this.isInitialized
    };
  }
}

// Exportar instância singleton
export const whatsappRealtimeManager = WhatsAppRealtimeManager.getInstance();