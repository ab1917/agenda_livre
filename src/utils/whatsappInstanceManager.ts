import { supabase } from '../integrations/supabase/client';
import { Database } from '../database.types';
import { EVOLUTION_API_CONFIG } from '@/config/evolutionApi';
import { EvolutionApiProxy } from './evolutionApiProxy';

interface CreateInstanceParams {
  professionalId: string;
  professionalName: string;
}

interface InstanceResponse {
  success: boolean;
  instanceName?: string;
  qrCode?: string | null;
  error?: string;
}

type WhatsAppConfig = Database['public']['Tables']['whatsapp_configs']['Row'];
type WhatsAppConfigInsert = Database['public']['Tables']['whatsapp_configs']['Insert'];
type WhatsAppConfigUpdate = Database['public']['Tables']['whatsapp_configs']['Update'];

/**
 * Gerenciador de instâncias WhatsApp usando Evolution API
 * Responsável por criar, gerenciar e monitorar instâncias WhatsApp
 */
export class WhatsAppInstanceManager {

  /**
   * Cria uma nova instância WhatsApp para um profissional
   */
  static async createInstance(params: CreateInstanceParams): Promise<InstanceResponse> {
    try {
      console.log('🔧 Criando instância WhatsApp para profissional:', params.professionalId);
      
      // Gerar nome único da instância baseado no ID do profissional
      const instanceName = `agenda_livre_${params.professionalId.replace(/-/g, '_')}`;
      
      // Verificar se o profissional já tem uma instância registrada no Supabase
      console.log('🔍 Verificando registro de instância no Supabase...');
      const { data: professionalData, error: professionalError } = await supabase
        .from('professionals')
        .select('evolution_instance_id')
        .eq('id', params.professionalId)
        .single();
      
      if (professionalError) {
        console.error('❌ Erro ao verificar profissional no Supabase:', professionalError);
      } else if (professionalData?.evolution_instance_id && professionalData.evolution_instance_id !== instanceName) {
        console.warn('⚠️ Profissional possui instância com nome diferente no Supabase:', professionalData.evolution_instance_id);
        console.log('🔄 Atualizando para usar o nome padronizado:', instanceName);
      }
      
      // Criar token para a instância
      const token = this.generateToken();
      
      // Tentar criar/recuperar instância na Evolution API
      console.log('🔍 Verificando/criando instância na Evolution API:', instanceName);
      let createResult;
      try {
        createResult = await EvolutionApiProxy.createInstance(instanceName, token);
        console.log('✅ Resultado da criação/verificação da instância:', createResult);
        
        if (!createResult) {
          throw new Error('Falha ao criar instância: resultado vazio');
        }
      } catch (error) {
        // Verificar se é o erro específico de "Invalid integration"
        if (error.message && error.message.includes('Invalid integration')) {
          console.error('❌ Erro de integração inválida: A chave da API não é válida');
          throw new Error('A chave da API da Evolution não é válida. Por favor, configure uma chave válida na aba "Configuração da API".');
        }
        console.error('❌ Erro ao criar instância na Evolution API:', error);
        throw error;
      }
      
      // Configurar webhook para a instância se necessário
      try {
        // Construir URL do webhook com o nome da instância
        let webhookUrl = EVOLUTION_API_CONFIG.N8N_WEBHOOK_URL;
        if (webhookUrl && webhookUrl.trim() !== '') {
          if (webhookUrl.includes(':instanceName')) {
            webhookUrl = webhookUrl.replace(':instanceName', instanceName);
          } else if (!webhookUrl.endsWith(instanceName)) {
            webhookUrl = `${webhookUrl}/${instanceName}`;
          }
          
          console.log('🔍 Configurando webhook para a instância:', webhookUrl);
          await EvolutionApiProxy.configureWebhook(instanceName, webhookUrl, [
            'connection.update',
            'qrcode.updated',
            'messages.upsert',
            'status.instance'
          ]);
          console.log('✅ Webhook configurado com sucesso');
        } else {
          console.log('ℹ️ Webhook não configurado: URL não definida');
        }
      } catch (webhookError) {
        console.warn('⚠️ Erro ao configurar webhook, continuando mesmo assim:', webhookError);
      }

      // Atualizar o profissional com o ID da instância no Supabase
      console.log('🔄 Atualizando registro do profissional no Supabase...');
      const { error: updateError } = await supabase
        .from('professionals')
        .update({ 
          evolution_instance_id: instanceName,
          updated_at: new Date().toISOString()
        })
        .eq('id', params.professionalId);

      if (updateError) {
        console.error('❌ Erro ao atualizar profissional no Supabase:', updateError);
        // Continuar mesmo com erro no Supabase, já que a instância foi criada na Evolution API
      } else {
        console.log('✅ Profissional atualizado com sucesso no Supabase');
      }

      // Registrar na tabela de conexões WhatsApp
      console.log('🔄 Registrando conexão WhatsApp...');
      await this.registerConnection(instanceName, params.professionalId, params.professionalName);
      console.log('✅ Conexão registrada com sucesso');

      // Obter QR Code
      console.log('🔄 Obtendo QR Code para a instância...');
      const qrCode = await this.getQRCode(instanceName);
      console.log('✅ QR Code obtido com sucesso');

      console.log('✅ Processo de criação/verificação de instância concluído com sucesso:', instanceName);
      
      return {
        success: true,
        instanceName,
        qrCode
      };

    } catch (error) {
      console.error('❌ Erro ao criar instância WhatsApp:', error);
      return {
        success: false,
        error: error.message || 'Erro desconhecido ao criar instância'
      };
    }
  }

  /**
   * Verifica se a instância está sincronizada entre Supabase e Evolution API
   */
  static async checkInstanceSync(instanceId: string): Promise<{ synced: boolean; action: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { synced: false, action: 'user_not_authenticated' };
      }
      
      // Verificar no Supabase
      const { data: supabaseInstance } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('instance_name', instanceId)
        .eq('professional_id', user.id)
        .single();
      
      // Verificar na Evolution API
      const evolutionExists = await EvolutionApiProxy.instanceExists(instanceId);
      
      if (supabaseInstance && evolutionExists) {
        return { synced: true, action: 'none' };
      } else if (supabaseInstance && !evolutionExists) {
        return { synced: false, action: 'recreate_evolution' };
      } else if (!supabaseInstance && evolutionExists) {
        return { synced: false, action: 'recreate_supabase' };
      } else {
        return { synced: false, action: 'create_both' };
      }
    } catch (error) {
      console.error('Erro ao verificar sincronização:', error);
      return { synced: false, action: 'error' };
    }
  }
  
  /**
   * Recupera automaticamente uma instância dessincronizada
   */
  static async recoverInstance(instanceId: string): Promise<boolean> {
    try {
      console.log(`🔄 Recuperando instância: ${instanceId}`);
      
      const syncStatus = await this.checkInstanceSync(instanceId);
      
      switch (syncStatus.action) {
        case 'recreate_evolution':
          console.log('🔄 Recriando instância na Evolution API...');
          return await EvolutionApiProxy.createInstance(instanceId);
          
        case 'recreate_supabase':
          console.log('🔄 Recriando registro no Supabase...');
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return false;
          
          const { error } = await supabase
            .from('whatsapp_connection')
            .insert({
              professional_id: user.id,
              instance_name: instanceId,
              status: 'created',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          
          return !error;
          
        case 'create_both':
          console.log('🔄 Criando instância completa...');
          return await this.createInstance();
          
        default:
          return syncStatus.synced;
      }
    } catch (error) {
      console.error('Erro ao recuperar instância:', error);
      return false;
    }
  }
  
  /**
   * Obtém o QR Code para conectar o WhatsApp
   */
  static async getQRCode(instanceName: string): Promise<string | null> {
    try {
      console.log('📱 Iniciando obtenção de QR Code para:', instanceName);
      
      // Primeiro, verificar se a instância existe no Supabase
      const { data: existingConnection } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('instance_name', instanceName)
        .single();
      
      if (!existingConnection) {
        console.log('⚠️ Instância não encontrada no Supabase:', instanceName);
        return null;
      }
      
      // Usar o proxy para obter o QR Code
      try {
        const data = await EvolutionApiProxy.getQRCode(instanceName);
        console.log('📱 QR Code obtido:', data);
        
        // Verificar se o QR Code está disponível
        // /instance/connect retorna {pairingCode, code, base64}
        // /instance/qrcode retorna {qrcode: {base64, code}} ou {qrcode: string}
        const qrCodeData = data?.base64
          || data?.qrcode?.base64
          || (typeof data?.qrcode === 'string' ? data?.qrcode : null);
        if (data && qrCodeData) {
          console.log('✅ QR code encontrado:', qrCodeData ? 'Sim' : 'Não');
          console.log('🔍 Tipo de QR code:', data.qrcode ? 'qrcode' : 'base64');
          
          // Salvar o QR code na tabela whatsapp_connection
          try {
            const { error } = await supabase
              .from('whatsapp_connection')
              .update({ 
                qr_code: qrCodeData,
                status: 'qr_ready',
                updated_at: new Date().toISOString() 
              })
              .eq('instance_name', instanceName);
            
            if (error) {
              console.error('❌ Erro ao salvar QR Code no banco:', error);
            } else {
              console.log('✅ QR Code salvo com sucesso na tabela whatsapp_connection');
            }
          } catch (dbError) {
            console.error('❌ Erro ao atualizar QR Code no banco:', dbError);
          }
          
          return qrCodeData;
        }
        
        // Se chegou até aqui mas não tem QR code, pode ser que a instância esteja conectada
        if (data && data.connected) {
          console.log('✅ Instância já está conectada');
          
          // Atualizar status no Supabase
          try {
            await supabase
              .from('whatsapp_connection')
              .update({ 
                status: 'connected',
                updated_at: new Date().toISOString() 
              })
              .eq('instance_name', instanceName);
          } catch (dbError) {
            console.error('❌ Erro ao atualizar status no banco:', dbError);
          }
          
          return null; // Não há QR code porque já está conectado
        }
        
        return null;
      } catch (proxyError) {
        console.error('❌ Erro ao obter QR Code via proxy:', proxyError);
        
        // Se o erro indica que a instância não existe na Evolution API,
        // tentar recriar a instância
        if (proxyError.message && 
            (proxyError.message.includes('não está respondendo') || 
             proxyError.message.includes('404') ||
             proxyError.message.includes('não existe'))) {
          
          console.log('🔄 Tentando recriar instância que não existe na Evolution API...');
          
          try {
            // Obter dados do profissional para recriar a instância
            const { data: professional } = await supabase
              .from('professionals')
              .select('id, name, evolution_instance_id')
              .eq('evolution_instance_id', instanceName)
              .single();
            
            if (professional) {
              console.log('🔄 Recriando instância para profissional:', professional.id);
              
              // Recriar a instância usando o método createInstance
              const recreateResult = await this.createInstance({
                professionalId: professional.id,
                professionalName: professional.name || 'Profissional'
              });
              
              if (recreateResult.success && recreateResult.qrCode) {
                console.log('✅ Instância recriada com sucesso, QR Code disponível');
                return recreateResult.qrCode;
              } else {
                console.error('❌ Falha ao recriar instância:', recreateResult.error);
                return null;
              }
            } else {
              console.error('❌ Profissional não encontrado para instância:', instanceName);
              return null;
            }
          } catch (recreateError) {
            console.error('❌ Erro ao tentar recriar instância:', recreateError);
            return null;
          }
        }
        
        return null;
      }
    } catch (error) {
      console.error('❌ Erro ao obter QR Code:', error);
      return null;
    }
  }

  /**
   * Verifica o status da conexão da instância
   */
  static async checkConnectionStatus(instanceName: string): Promise<{
    connected: boolean;
    status: string;
    phoneNumber?: string;
  }> {
    try {
      // Usar o proxy para verificar o status da conexão
      const data = await EvolutionApiProxy.checkConnectionStatus(instanceName);
      
      // Log completo da resposta para debug
      console.log('🔍 Resposta completa da Evolution API:', JSON.stringify(data, null, 2));
      
      // Tentar diferentes campos possíveis para o status
      const rawStatus = data?.state || data?.status || data?.instance?.state || data?.instance?.status;
      const connected = rawStatus === 'open';
      
      // Tentar diferentes campos para o número de telefone
      const phoneNumber = data?.instance?.owner || data?.owner || data?.instance?.phoneNumber || data?.phoneNumber;
      
      const connectionStatus = {
        connected,
        status: connected ? 'connected' : 'disconnected',
        phoneNumber: phoneNumber || undefined
      };
      
      console.log(`📱 Status da instância ${instanceName}: ${rawStatus} → ${connectionStatus.status} (conectado: ${connected})`);
      console.log(`📞 Número de telefone detectado: ${phoneNumber}`);
      
      // Atualizar o status e o número de telefone na tabela whatsapp_connection
      if (connectionStatus.connected || connectionStatus.phoneNumber) {
        try {
          const updateData: any = {
            status: connectionStatus.status,
            phone_connected: connectionStatus.connected,
            updated_at: new Date().toISOString()
          };
          
          // Adicionar número de telefone se disponível
          if (connectionStatus.phoneNumber) {
            updateData.phone_number = connectionStatus.phoneNumber;
            updateData.last_connected_at = new Date().toISOString();
          }
          
          console.log('🔄 Atualizando status da conexão no banco:', updateData);
          
          const { error } = await supabase
            .from('whatsapp_connection')
            .update(updateData)
            .eq('instance_name', instanceName);
          
          if (error) {
            console.error('❌ Erro ao atualizar status no banco:', error);
          } else {
            console.log('✅ Status atualizado com sucesso na tabela whatsapp_connection');
            
            // Se conectado, também atualizar a tabela whatsapp_configs
            if (connectionStatus.connected && connectionStatus.phoneNumber) {
              const { error: configError } = await supabase
                .from('whatsapp_configs')
                .update({ 
                  phone_number: connectionStatus.phoneNumber,
                  updated_at: new Date().toISOString() 
                })
                .eq('instance_id', instanceName);
              
              if (configError) {
                console.error('❌ Erro ao atualizar whatsapp_configs:', configError);
              } else {
                console.log('✅ Número de telefone atualizado na tabela whatsapp_configs');
              }
            }
          }
        } catch (dbError) {
          console.error('❌ Erro ao atualizar status no banco:', dbError);
        }
      }
      
      return connectionStatus;
    } catch (error) {
      console.error('❌ Erro ao verificar status:', error);
      return { connected: false, status: 'error' };
    }
  }

  /**
   * Registra a conexão na tabela whatsapp_connection
   * 
   * Nota: Usando SQL direto via RPC para contornar problemas de cache de esquema
   */
  private static async registerConnection(
    instanceName: string, 
    professionalId: string, 
    professionalName: string
  ): Promise<void> {
    try {
      console.log('🔄 Registrando conexão para instância:', instanceName);
      console.log('👤 Dados do profissional:', { professionalId, professionalName });
      
      // Primeiro, tentar usar o método upsert padrão com os dados do profissional
      const { error } = await supabase.from('whatsapp_connection').upsert({
        instance_name: instanceName,
        status: 'qr_ready',
        updated_at: new Date().toISOString(),
        professional_id: professionalId,
        professional_name: professionalName
      }, {
        onConflict: 'instance_name'
      });
      
      if (error) {
        console.log('⚠️ Erro ao registrar conexão, tentando SQL direto:', error);
        
        // Se falhar, tentar SQL direto via RPC
        const { error: sqlError } = await supabase.rpc('upsert_whatsapp_connection', {
          p_instance_name: instanceName,
          p_status: 'qr_ready',
          p_updated_at: new Date().toISOString(),
          p_professional_id: professionalId,
          p_professional_name: professionalName
        });
        
        // Se ainda houver erro, tentamos um upsert simples
        if (sqlError) {
          console.log('⚠️ Erro no SQL direto, tentando upsert simples:', sqlError);
          
          const { error: upsertError } = await supabase
            .from('whatsapp_connection')
            .upsert({
              instance_name: instanceName,
              status: 'qr_ready',
              updated_at: new Date().toISOString(),
              professional_id: professionalId,
              professional_name: professionalName
            }, {
              onConflict: 'instance_name'
            });
          
          // Se ainda houver erro, tentamos uma inserção simples sem as colunas problemáticas
          if (upsertError) {
            console.log('⚠️ Erro no upsert simples, tentando inserção:', upsertError);
            
            const { error: insertError } = await supabase
              .from('whatsapp_connection')
              .insert({
                instance_name: instanceName,
                status: 'qr_ready',
                professional_id: professionalId,
                professional_name: professionalName
              });
            
            if (insertError) {
              console.error('❌ Erro na inserção simples:', insertError);
              throw insertError;
            }
          }
        }
      }
      
      console.log('✅ Conexão registrada com sucesso para instância:', instanceName);
    } catch (error) {
      console.error('❌ Erro ao registrar conexão WhatsApp:', error);
      throw error;
    }
  }

  /**
   * Gera um token único para a instância
   */
  private static generateToken(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Deleta uma instância WhatsApp
   * 
   * Envia um evento para o webhook n8n que irá remover a instância
   * do Supabase e da Evolution API
   * 
   * Em caso de falha no webhook, tenta deletar diretamente
   */
  static async deleteInstance(instanceName: string): Promise<boolean> {
    console.log('🔄 Iniciando processo de exclusão para instância:', instanceName);
    
    let webhookSuccess = false;
    let directDeletionSuccess = false;
    
    // Primeiro, tentar via webhook n8n (método preferencial)
    try {
      // Construir URL do webhook
      let webhookUrl = EVOLUTION_API_CONFIG.N8N_WEBHOOK_URL;
      if (webhookUrl && webhookUrl.trim() !== '') {
        if (webhookUrl.includes(':instanceName')) {
          webhookUrl = webhookUrl.replace(':instanceName', instanceName);
        } else if (!webhookUrl.endsWith(instanceName)) {
          webhookUrl = `${webhookUrl}/${instanceName}`;
        }
        
        console.log('🔄 Enviando evento de exclusão para webhook n8n:', webhookUrl);
        
        // Enviar evento delete_instance para o webhook n8n
        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${EVOLUTION_API_CONFIG.WEBHOOK_AUTH_TOKEN || ''}`
          },
          body: JSON.stringify({
            event: 'delete_instance',
            instanceName: instanceName,
            timestamp: new Date().toISOString()
          })
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`❌ Erro na resposta do webhook: ${errorText}`);
          throw new Error(`Erro ao enviar evento para webhook: ${response.status} ${response.statusText}`);
        }
        
        const result = await response.json();
        console.log('✅ Resposta do webhook:', result);
        webhookSuccess = true;
      } else {
        console.log('ℹ️ URL do webhook não configurada, pulando esta etapa');
      }
    } catch (webhookError) {
      const errorMessage = webhookError instanceof Error ? webhookError.message : String(webhookError);
      console.error('❌ Erro ao usar webhook para exclusão:', errorMessage);
      console.log('ℹ️ Tentando exclusão direta como fallback...');
    }
    
    // Se o webhook falhou ou não está configurado, tentar exclusão direta
    if (!webhookSuccess) {
      try {
        // 1. Deletar diretamente na Evolution API
        console.log('🔄 Tentando deletar instância diretamente na Evolution API...');
        await EvolutionApiProxy.deleteInstance(instanceName);
        console.log('✅ Instância deletada com sucesso na Evolution API');
        
        // 2. Atualizar registros no Supabase
        console.log('🔄 Atualizando registros no Supabase...');
        
        // Encontrar o profissional associado a esta instância
        const { data: professionalData } = await supabase
          .from('professionals')
          .select('id')
          .eq('evolution_instance_id', instanceName)
          .maybeSingle();
        
        if (professionalData) {
          console.log('✅ Profissional encontrado:', professionalData.id);
          
          // Limpar o ID da instância no registro do profissional
          const { error: updateError } = await supabase
            .from('professionals')
            .update({ 
              evolution_instance_id: null,
              updated_at: new Date().toISOString()
            })
            .eq('id', professionalData.id);
          
          if (updateError) {
            console.error('❌ Erro ao atualizar profissional:', updateError);
          } else {
            console.log('✅ Registro do profissional atualizado com sucesso');
          }
        } else {
          console.log('ℹ️ Nenhum profissional encontrado para esta instância');
        }
        
        // Limpar registros relacionados no banco de dados
        console.log('🔄 Limpando registros relacionados no banco de dados...');
        
        // 1. Remover da tabela whatsapp_connection
        const { error: connectionError } = await supabase
          .from('whatsapp_connection')
          .delete()
          .eq('instance_name', instanceName);
        
        if (connectionError) {
          console.error('❌ Erro ao remover registro da whatsapp_connection:', connectionError);
        } else {
          console.log('✅ Registro removido da whatsapp_connection com sucesso');
        }
        
        // 2. Remover da tabela whatsapp_configs
        const { error: configError } = await supabase
          .from('whatsapp_configs')
          .delete()
          .eq('instance_name', instanceName);
        
        if (configError) {
          console.error('❌ Erro ao remover registro da whatsapp_configs:', configError);
        } else {
          console.log('✅ Registro removido da whatsapp_configs com sucesso');
        }
        
        directDeletionSuccess = true;
      } catch (directError) {
        console.error('❌ Erro ao deletar instância diretamente:', directError);
      }
    }
    
    // Verificar resultado final
    const success = webhookSuccess || directDeletionSuccess;
    
    if (success) {
      console.log('✅ Processo de exclusão concluído com sucesso para instância:', instanceName);
    } else {
      console.error('❌ Falha no processo de exclusão para instância:', instanceName);
    }
    
    return success;
  }

  /**
   * Atualiza/reinicia uma instância WhatsApp
   */
  static async refreshInstance(instanceName: string): Promise<boolean> {
    try {
      console.log('🔄 Iniciando refresh da instância:', instanceName);
      
      // Tentar reiniciar a instância usando o proxy
      const result = await EvolutionApiProxy.restartInstance(instanceName);
      
      if (result && result.success) {
        console.log('✅ Instância reiniciada com sucesso:', instanceName);
        
        // Aguardar um momento para que a instância seja reiniciada
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Verificar o status após o restart
        const status = await this.checkConnectionStatus(instanceName);
        
        // Atualizar status no banco
        try {
          await supabase
            .from('whatsapp_connection')
            .update({ 
              status: status.connected ? 'connected' : 'qr_ready',
              updated_at: new Date().toISOString() 
            })
            .eq('instance_name', instanceName);
        } catch (dbError) {
          console.error('❌ Erro ao atualizar status no banco:', dbError);
        }
        
        return true;
      } else {
        console.error('❌ Falha ao reiniciar instância:', result?.error || 'Erro desconhecido');
        return false;
      }
    } catch (error) {
      console.error('❌ Erro ao fazer refresh da instância:', error);
      return false;
    }
  }

  /**
   * Atualiza o QR Code de uma instância
   */
  static async refreshQRCode(instanceName: string): Promise<string | null> {
    try {
      console.log('🔄 Atualizando QR Code para instância:', instanceName);
      
      // Primeiro, tentar reiniciar a instância para gerar novo QR
      await this.refreshInstance(instanceName);
      
      // Aguardar um momento
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Obter novo QR Code
      const qrCode = await this.getQRCode(instanceName);
      
      if (qrCode) {
        console.log('✅ QR Code atualizado com sucesso');
        return qrCode;
      } else {
        console.log('⚠️ Não foi possível obter novo QR Code');
        return null;
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar QR Code:', error);
      return null;
    }
  }

  /**
   * Atualiza configurações de uma instância
   */
  static async updateInstance(instanceName: string, updateData: any = {}): Promise<boolean> {
    try {
      console.log('🔄 Atualizando configurações da instância:', instanceName);
      
      // Se não há dados específicos para atualizar, fazer um refresh simples
      if (!updateData || Object.keys(updateData).length === 0) {
        return await this.refreshInstance(instanceName);
      }
      
      // Tentar atualizar via proxy (se suportado)
      try {
        // Por enquanto, como não temos um método específico de update no proxy,
        // vamos fazer um refresh e depois reconfigurar o webhook se necessário
        const refreshResult = await this.refreshInstance(instanceName);
        
        if (refreshResult && updateData.webhook) {
          await this.configureWebhook(instanceName);
        }
        
        return refreshResult;
      } catch (error) {
        console.error('❌ Erro ao atualizar instância:', error);
        return false;
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar instância:', error);
      return false;
    }
  }

  /**
   * Configura webhook para uma instância existente
   */
  static async configureWebhook(instanceName: string): Promise<boolean> {
    try {
      const webhookUrl = `${EVOLUTION_API_CONFIG.N8N_WEBHOOK_URL}/evolution-api/connection-status/${instanceName}`;
      
      // Usar o proxy para configurar o webhook
      const events = [
        'APPLICATION_STARTUP',
        'QRCODE_UPDATED', 
        'CONNECTION_UPDATE',
        'MESSAGES_UPSERT'
      ];
      
      const result = await EvolutionApiProxy.configureWebhook(instanceName, webhookUrl, events);
      
      if (result) {
        console.log(`✅ Webhook configurado para instância ${instanceName}: ${webhookUrl}`);
      } else {
        console.error(`❌ Erro ao configurar webhook para ${instanceName}`);
      }

      return !!result;
    } catch (error) {
      console.error('❌ Erro ao configurar webhook:', error);
      return false;
    }
  }
}
