import { supabase } from '@/integrations/supabase/client';
import { EVOLUTION_API_CONFIG } from '@/config/evolutionApi';
import { ApiKeyConfig } from './apiKeyConfig';
import { WhatsAppInstanceManager } from './whatsappInstanceManager';

/**
 * Interface para dados de conexão WhatsApp
 */
export interface WhatsAppConnectionData {
  instanceName: string;
  status: 'disconnected' | 'qr_ready' | 'connected' | 'error';
  qrCode?: string;
  phoneNumber?: string;
  lastConnectedAt?: string;
  errorMessage?: string;
  profileName?: string;
  profilePictureUrl?: string;
  connectionDetails?: {
    isOnline: boolean;
    lastSeen?: string;
    platform?: string;
  };
}

/**
 * Interface para resposta da Evolution API
 */
interface EvolutionApiResponse {
  success?: boolean;
  data?: any;
  error?: string;
  message?: string;
}

/**
 * Novo gerenciador WhatsApp simplificado e robusto
 */
export class WhatsAppManager {
  private static readonly BASE_URL = EVOLUTION_API_CONFIG.USE_DIRECT_ACCESS
    ? EVOLUTION_API_CONFIG.URL
    : EVOLUTION_API_CONFIG.EVOLUTION_PROXY_URL;
  private static readonly WEBHOOK_URL = EVOLUTION_API_CONFIG.N8N_WEBHOOK_URL;

  /**
   * Obtém a chave da API configurada
   */
  private static getApiKey(): string {
    // No modo proxy, a apikey não é necessária no frontend
    if (!EVOLUTION_API_CONFIG.USE_DIRECT_ACCESS) {
      return 'proxy';
    }
    const storedKey = ApiKeyConfig.getEvolutionApiKey();
    if (storedKey && storedKey.trim() !== '') {
      return storedKey;
    }
    const envKey = EVOLUTION_API_CONFIG.KEY;
    if (envKey && envKey.trim() !== '' && envKey !== 'evolution123') {
      return envKey;
    }
    throw new Error('Chave da Evolution API não configurada');
  }

  /**
   * Faz uma requisição para a Evolution API
   */
  private static async makeRequest(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
    body?: any
  ): Promise<EvolutionApiResponse> {
    try {
      const apiKey = this.getApiKey();
      const url = `${this.BASE_URL}${endpoint}`;
      
      console.log(`🔄 Requisição ${method} para: ${url}`);
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(EVOLUTION_API_CONFIG.USE_DIRECT_ACCESS
            ? { 'apikey': apiKey }
            : {
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
                'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY || '',
              }
          ),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      
      const responseText = await response.text();
      let data: any;
      
      try {
        data = JSON.parse(responseText);
      } catch {
        data = { message: responseText };
      }
      
      if (!response.ok) {
        console.error(`❌ Erro ${response.status}:`, data);
        return {
          success: false,
          error: data.message || `Erro ${response.status}: ${response.statusText}`,
          data
        };
      }
      
      console.log('✅ Resposta recebida:', data);
      return {
        success: true,
        data
      };
    } catch (error) {
      console.error('❌ Erro na requisição:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * Verifica se uma instância existe
   */
  static async instanceExists(instanceName: string): Promise<boolean> {
    try {
      const response = await this.makeRequest(`/instance/connectionState/${instanceName}`);
      return response.success === true;
    } catch {
      return false;
    }
  }

  /**
   * Cria uma nova instância
   */
  static async createInstance(instanceName: string): Promise<EvolutionApiResponse> {
    console.log(`🔧 Criando instância: ${instanceName}`);
    
    // Verificar se já existe
    const exists = await this.instanceExists(instanceName);
    if (exists) {
      console.log('ℹ️ Instância já existe');
      return { success: true, data: { instanceName } };
    }
    
    // Criar nova instância
    const response = await this.makeRequest('/instance/create', 'POST', {
      instanceName,
      token: instanceName,
      qrcode: true,
      integration: 'WHATSAPP-BAILEYS'
    });
    
    if (response.success) {
      // Configurar webhook se disponível
      if (this.WEBHOOK_URL) {
        await this.configureWebhook(instanceName);
      }
    }
    
    return response;
  }

  /**
   * Configura webhook para a instância
   */
  static async configureWebhook(instanceName: string): Promise<void> {
    if (!this.WEBHOOK_URL) {
      console.log('ℹ️ URL do webhook não configurada');
      return;
    }
    
    try {
      const webhookUrl = this.WEBHOOK_URL.replace(':instanceName', instanceName);
      
      await this.makeRequest(`/webhook/set/${instanceName}`, 'POST', {
        url: webhookUrl,
        events: [
          'CONNECTION_UPDATE',
          'QRCODE_UPDATED',
          'MESSAGES_UPSERT'
        ],
        webhook_by_events: false
      });
      
      console.log('✅ Webhook configurado');
    } catch (error) {
      console.warn('⚠️ Erro ao configurar webhook:', error);
    }
  }

  /**
   * Obtém o QR Code da instância
   */
  static async getQRCode(instanceName: string): Promise<string | null> {
    console.log(`📱 Obtendo QR Code para: ${instanceName}`);
    
    // Tentar endpoint principal /instance/qrcode
    let response = await this.makeRequest(`/instance/qrcode/${instanceName}`);
    
    if (response.success && response.data) {
      // Pode vir como qrcode.base64, qrcode (string), ou base64 direto
      const qrCode = response.data.qrcode?.base64
        || (typeof response.data.qrcode === 'string' ? response.data.qrcode : null)
        || response.data.base64;
      if (qrCode) {
        console.log('✅ QR Code obtido com sucesso');
        return qrCode;
      }
    }
    
    // Tentar endpoint /instance/connect (retorna {pairingCode, code, base64})
    response = await this.makeRequest(`/instance/connect/${instanceName}`);
    
    if (response.success && response.data) {
      const qrCode = response.data.base64
        || response.data.qrcode?.base64
        || (typeof response.data.qrcode === 'string' ? response.data.qrcode : null);
      if (qrCode) {
        console.log('✅ QR Code obtido do endpoint alternativo');
        return qrCode;
      }
    }
    
    console.log('❌ QR Code não encontrado');
    return null;
  }

  /**
   * Verifica o status da conexão via endpoint /instance/status
   */
  static async checkInstanceStatus(instanceName: string): Promise<{
    connected: boolean;
    phoneNumber?: string;
    status?: string;
    profileName?: string;
    profilePictureUrl?: string;
  }> {
    console.log(`🔍 Verificando status da instância: ${instanceName}`);
    
    // Primeiro tentar o endpoint /instance/status
    let response = await this.makeRequest(`/instance/status/${instanceName}`);
    
    if (!response.success) {
      console.log('⚠️ Endpoint /instance/status falhou, tentando /instance/connectionState');
      // Fallback para connectionState
      response = await this.makeRequest(`/instance/connectionState/${instanceName}`);
    }
    
    if (!response.success) {
      console.log('❌ Falha em ambos os endpoints de status');
      return { connected: false };
    }
    
    const data = response.data;
    console.log('🔍 Dados do status da instância:', JSON.stringify(data, null, 2));
    
    // Verificar diferentes estruturas de resposta
    const instanceData = data?.instance || data;
    const state = instanceData?.state || data?.status;
    const owner = instanceData?.owner || data?.phoneNumber;
    
    console.log('🔍 Estado extraído:', state);
    console.log('🔍 Owner/Phone extraído:', owner);
    
    const connected = state === 'open' || state === 'CONNECTED';
    
    console.log(`📊 Status final: ${connected ? 'Conectado' : 'Desconectado'}`);
    
    return {
      connected,
      phoneNumber: owner,
      status: state,
      profileName: instanceData?.profileName || data?.profileName,
      profilePictureUrl: instanceData?.profilePictureUrl || data?.profilePictureUrl
    };
  }

  /**
   * Verifica o status da conexão (método legado mantido para compatibilidade)
   */
  static async getConnectionStatus(instanceName: string): Promise<{
    connected: boolean;
    phoneNumber?: string;
    status?: string;
  }> {
    console.log(`🔍 Verificando status da conexão: ${instanceName}`);
    
    const response = await this.makeRequest(`/instance/connectionState/${instanceName}`);
    
    if (!response.success) {
      console.log('❌ Falha na requisição de status');
      return { connected: false };
    }
    
    const data = response.data;
    console.log('🔍 Dados completos da resposta:', JSON.stringify(data, null, 2));
    console.log('🔍 Estado da instância:', data?.instance?.state);
    console.log('🔍 Owner da instância:', data?.instance?.owner);
    
    const connected = data?.instance?.state === 'open';
    const phoneNumber = data?.instance?.owner;
    
    console.log(`📊 Status calculado: ${connected ? 'Conectado' : 'Desconectado'}`);
    console.log(`📊 Estado bruto: '${data?.instance?.state}'`);
    
    return {
      connected,
      phoneNumber,
      status: data?.instance?.state
    };
  }

  /**
   * Desconecta uma instância
   */
  static async disconnectInstance(instanceName: string): Promise<EvolutionApiResponse> {
    console.log(`🔌 Desconectando instância: ${instanceName}`);
    
    return await this.makeRequest(`/instance/logout/${instanceName}`, 'DELETE');
  }

  /**
   * Remove uma instância completamente
   */
  static async deleteInstance(instanceName: string): Promise<EvolutionApiResponse> {
    console.log(`🗑️ Removendo instância: ${instanceName}`);
    
    // Tentar desconectar primeiro
    await this.disconnectInstance(instanceName);
    
    // Remover instância
    return await this.makeRequest(`/instance/delete/${instanceName}`, 'DELETE');
  }

  /**
   * Obtém dados completos da conexão para um profissional
   */
  static async getConnectionData(professionalId: string): Promise<WhatsAppConnectionData> {
    try {
      // Buscar dados do profissional
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id, name, evolution_instance_id')
        .eq('id', professionalId)
        .single();
      
      if (profError || !professional) {
        throw new Error('Profissional não encontrado');
      }
      
      // Gerar nome da instância
      const instanceName = professional.evolution_instance_id || 
        `agenda_livre_${professional.id.replace(/-/g, '_')}`;
      
      // Buscar dados do banco
      const { data: dbConnection } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('instance_name', instanceName)
        .single();
      
      // Verificar status na Evolution API usando o método correto
      const instanceStatus = await WhatsAppInstanceManager.checkConnectionStatus(instanceName);
      
      let status: WhatsAppConnectionData['status'] = 'disconnected';
      let qrCode: string | undefined;
      
      if (instanceStatus.connected) {
        status = 'connected';
      } else {
        // Tentar obter QR Code
        qrCode = await this.getQRCode(instanceName) || undefined;
        if (qrCode) {
          status = 'qr_ready';
        }
      }
      
      const connectionData: WhatsAppConnectionData = {
        instanceName,
        status,
        qrCode,
        phoneNumber: instanceStatus.phoneNumber,
        lastConnectedAt: status === 'connected' ? new Date().toISOString() : dbConnection?.last_connected_at,
        profileName: undefined,
        profilePictureUrl: undefined,
        connectionDetails: {
          isOnline: instanceStatus.connected,
          lastSeen: status === 'connected' ? new Date().toISOString() : undefined,
          platform: 'WhatsApp'
        }
      };
      
      // Atualizar banco de dados
      await supabase
        .from('whatsapp_connection')
        .upsert({
          instance_name: instanceName,
          professional_id: professional.id,
          professional_name: professional.name,
          status,
          phone_number: instanceStatus.phoneNumber || null,
          last_connected_at: status === 'connected' ? new Date().toISOString() : dbConnection?.last_connected_at,
          qr_code: qrCode || null,
          profile_name: null,
          profile_picture_url: null,
          updated_at: new Date().toISOString(),
          ...(status === 'connected' && !dbConnection?.last_connected_at ? {
            last_connected_at: new Date().toISOString()
          } : {})
        }, {
          onConflict: 'instance_name'
        });
      
      return connectionData;
    } catch (error) {
      console.error('❌ Erro ao obter dados da conexão:', error);
      throw error;
    }
  }

  /**
   * Cria uma nova conexão WhatsApp para um profissional
   */
  static async createConnection(professionalId: string): Promise<WhatsAppConnectionData> {
    try {
      // Buscar dados do profissional
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id, name')
        .eq('id', professionalId)
        .single();
      
      if (profError || !professional) {
        throw new Error('Profissional não encontrado');
      }
      
      // Gerar nome da instância
      const instanceName = `agenda_livre_${professional.id.replace(/-/g, '_')}`;
      
      // Criar instância na Evolution API
      const createResult = await this.createInstance(instanceName);
      
      if (!createResult.success) {
        throw new Error(createResult.error || 'Falha ao criar instância');
      }
      
      // Atualizar ID da instância no profissional
      await supabase
        .from('professionals')
        .update({ evolution_instance_id: instanceName })
        .eq('id', professionalId);
      
      // Obter QR Code
      const qrCode = await this.getQRCode(instanceName);
      
      const connectionData: WhatsAppConnectionData = {
        instanceName,
        status: qrCode ? 'qr_ready' : 'disconnected',
        qrCode: qrCode || undefined
      };
      
      // Salvar no banco
      await supabase
        .from('whatsapp_connection')
        .upsert({
          instance_name: instanceName,
          professional_id: professional.id,
          professional_name: professional.name,
          status: connectionData.status,
          qr_code: qrCode,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'instance_name'
        });
      
      return connectionData;
    } catch (error) {
      console.error('❌ Erro ao criar conexão:', error);
      throw error;
    }
  }

  /**
   * Verifica o status de múltiplas instâncias de uma vez
   */
  static async checkMultipleInstancesStatus(instanceNames: string[]): Promise<Map<string, any>> {
    const statusMap = new Map();
    
    const promises = instanceNames.map(async (instanceName) => {
      try {
        const status = await WhatsAppInstanceManager.checkConnectionStatus(instanceName);
        statusMap.set(instanceName, status);
      } catch (error) {
        console.error(`❌ Erro ao verificar status de ${instanceName}:`, error);
        statusMap.set(instanceName, { connected: false, error: error.message });
      }
    });
    
    await Promise.all(promises);
    return statusMap;
  }

  /**
   * Monitora o status de uma instância com callback
   */
  static startStatusMonitoring(
    instanceName: string, 
    callback: (status: any) => void, 
    intervalMs: number = 10000
  ): NodeJS.Timeout {
    console.log(`🔄 Iniciando monitoramento de status para: ${instanceName}`);
    
    const interval = setInterval(async () => {
      try {
        const status = await WhatsAppInstanceManager.checkConnectionStatus(instanceName);
        callback(status);
      } catch (error) {
        console.error('❌ Erro no monitoramento:', error);
        callback({ connected: false, error: error.message });
      }
    }, intervalMs);
    
    return interval;
  }

  /**
   * Para o monitoramento de status
   */
  static stopStatusMonitoring(interval: NodeJS.Timeout): void {
    clearInterval(interval);
    console.log('⏹️ Monitoramento de status parado');
  }

  /**
   * Atualiza o QR Code de uma instância
   */
  static async refreshQRCode(instanceName: string): Promise<string | null> {
    try {
      console.log(`🔄 Atualizando QR Code para: ${instanceName}`);
      
      // Obter novo QR Code
      const qrCode = await this.getQRCode(instanceName);
      
      if (qrCode) {
        // Atualizar no banco de dados
        await supabase
          .from('whatsapp_connection')
          .update({
            qr_code: qrCode,
            status: 'qr_ready',
            updated_at: new Date().toISOString()
          })
          .eq('instance_name', instanceName);
        
        console.log('✅ QR Code atualizado com sucesso');
        return qrCode;
      } else {
        console.log('⚠️ Não foi possível obter novo QR Code');
        return null;
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar QR Code:', error);
      throw error;
    }
  }

  /**
   * Remove uma conexão WhatsApp
   */
  static async removeConnection(instanceName: string): Promise<void> {
    try {
      // Remover da Evolution API
      await this.deleteInstance(instanceName);
      
      // Limpar dados do banco
      await supabase
        .from('whatsapp_connection')
        .delete()
        .eq('instance_name', instanceName);
      
      // Limpar ID da instância do profissional
      await supabase
        .from('professionals')
        .update({ evolution_instance_id: null })
        .eq('evolution_instance_id', instanceName);
      
      console.log('✅ Conexão removida com sucesso');
    } catch (error) {
      console.error('❌ Erro ao remover conexão:', error);
      throw error;
    }
  }
}