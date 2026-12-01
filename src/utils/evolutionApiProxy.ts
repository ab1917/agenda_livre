/**
 * Proxy para a Evolution API
 * Este utilitário encapsula todas as chamadas à Evolution API
 */

import { EVOLUTION_API_CONFIG } from '@/config/evolutionApi';
import { ApiKeyConfig } from '@/utils/apiKeyConfig';

/**
 * Classe para gerenciar requisições à Evolution API
 * Centraliza todas as chamadas à API para facilitar o gerenciamento
 */
export class EvolutionApiProxy {
  /**
   * Obtém a chave da API para usar nas requisições
   * Prioriza a chave do localStorage, depois a chave da configuração
   */
  private static getApiKey(): string {
    // No modo proxy, a apikey não é necessária no frontend
    if (!EVOLUTION_API_CONFIG.USE_DIRECT_ACCESS) {
      return '';
    }
    // Verificar primeiro no localStorage
    const storedKey = ApiKeyConfig.getEvolutionApiKey();
    if (storedKey) {
      return storedKey;
    }
    return EVOLUTION_API_CONFIG.KEY;
  }

  /**
   * Realiza uma requisição à Evolution API
   * @param endpoint Endpoint da API (sem a URL base)
   * @param method Método HTTP
   * @param body Corpo da requisição (opcional)
   * @returns Resposta da API
   */
  static async request<T>(endpoint: string, method: string = 'GET', body?: any): Promise<T> {
    // Decidir se usar acesso direto ou proxy baseado na configuração
    const useDirectAccess = EVOLUTION_API_CONFIG.USE_DIRECT_ACCESS;
    
    let url: string;
    if (useDirectAccess) {
      url = `${EVOLUTION_API_CONFIG.URL}${endpoint}${endpoint.includes('?') ? '&' : '?'}t=${Date.now()}`;
    } else {
      // Proxy via Supabase Edge Function: a URL do proxy já inclui a base,
      // o path da Evolution API é adicionado como sufixo
      const proxyBase = EVOLUTION_API_CONFIG.EVOLUTION_PROXY_URL;
      url = `${proxyBase}${endpoint}${endpoint.includes('?') ? '&' : '?'}t=${Date.now()}`;
    }
    
    try {
      console.log(`🔄 Fazendo requisição ${useDirectAccess ? 'DIRETA' : 'via PROXY'} para: ${url}`);
      console.log(`Método: ${method}`);
      console.log(`Corpo: ${body ? JSON.stringify(body) : 'Nenhum'}`);
      
      // Obter a chave da API usando o método getApiKey
      const apiKey = this.getApiKey();
      
      // No modo proxy, a apikey da Evolution é injetada pelo servidor — não precisa validar aqui
      if (useDirectAccess && (!apiKey || apiKey.trim() === '')) {
        throw new Error('Chave da API não configurada. Configure a variável VITE_EVOLUTION_API_KEY no arquivo .env.');
      }
      
      const headers: HeadersInit = useDirectAccess
        ? {
            'apikey': apiKey,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          }
        : {
            // Proxy via Supabase Edge Function — autenticar com anon key do Supabase
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY || '',
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          };
      
      const requestOptions: RequestInit = {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      };
      
      const response = await fetch(url, requestOptions);
      
      console.log(`Status da resposta: ${response.status}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Erro na resposta: ${errorText}`);
        throw new Error(`Erro na requisição: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      // Verificar se a resposta é JSON
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        console.log('Resposta recebida:', data);
        return data as T;
      } else {
        const text = await response.text();
        console.log('Resposta recebida (texto):', text);
        return text as unknown as T;
      }
    } catch (error) {
      // Log seguro para evitar DOMException com objetos de erro complexos/cross-origin
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Erro ao fazer requisição:', errorMessage);
      throw error;
    }
  }

  /**
   * Verifica se uma instância existe
   */
  static async instanceExists(instanceName: string): Promise<boolean> {
    try {
      console.log('🔍 Verificando se instância existe:', instanceName);
      
      // Tentar primeiro o endpoint connectionState
      try {
        const response = await this.request(`/instance/connectionState/${instanceName}`, 'GET');
        console.log('✅ Instância existe (connectionState), resposta:', response);
        return true;
      } catch (connectionError) {
        console.log('⚠️ Erro no connectionState, tentando endpoint status:', connectionError);
        
        // Se falhar, tentar o endpoint status
        try {
          const statusResponse = await this.request(`/instance/status/${instanceName}`, 'GET');
          console.log('✅ Instância existe (status), resposta:', statusResponse);
          return true;
        } catch (statusError) {
          console.log('⚠️ Erro no status, tentando listar instâncias:', statusError);
          
          // Como último recurso, tentar listar todas as instâncias e procurar a nossa
          try {
            const instancesResponse = await this.request('/instance/fetchInstances', 'GET');
            console.log('📋 Lista de instâncias:', instancesResponse);
            
            if (Array.isArray(instancesResponse)) {
              const instanceFound = instancesResponse.some(instance => 
                instance.name === instanceName || 
                instance.instanceName === instanceName ||
                instance.instance === instanceName
              );
              console.log(`${instanceFound ? '✅' : '❌'} Instância ${instanceFound ? 'encontrada' : 'não encontrada'} na lista`);
              return instanceFound;
            }
            
            // Se a resposta não for um array, verificar se é um objeto com a instância
            if (instancesResponse && typeof instancesResponse === 'object') {
              const hasInstance = instancesResponse[instanceName] || 
                                instancesResponse.instances?.[instanceName] ||
                                Object.keys(instancesResponse).includes(instanceName);
              console.log(`${hasInstance ? '✅' : '❌'} Instância ${hasInstance ? 'encontrada' : 'não encontrada'} no objeto`);
              return hasInstance;
            }
            
            console.log('❌ Formato de resposta inesperado ao listar instâncias');
            return false;
          } catch (listError) {
            console.log('❌ Erro ao listar instâncias:', listError);
            
            // Se todos os métodos falharam, verificar se é erro 404 (instância não existe)
            const isNotFoundError = (error: any) => {
              return error.message && (
                error.message.includes('404') || 
                error.message.includes('Not Found') ||
                error.message.includes('Instance not found') ||
                error.message.includes('not found')
              );
            };
            
            if (isNotFoundError(connectionError) || isNotFoundError(statusError) || isNotFoundError(listError)) {
              console.log('❌ Instância não existe (erro 404 detectado)');
              return false;
            }
            
            // Para outros tipos de erro, assumir que a instância pode existir mas há problema de conectividade
            console.log('⚠️ Erro de conectividade, assumindo que instância pode existir');
            return true;
          }
        }
      }
    } catch (error) {
      console.log('❌ Erro geral ao verificar existência da instância:', error);
      // Para erros gerais, ser conservador e assumir que não existe
      return false;
    }
  }

  /**
   * Limpa uma instância órfã do Supabase quando ela não existe na Evolution API
   */
  static async cleanOrphanInstance(instanceName: string): Promise<void> {
    try {
      console.log(`🧹 Limpando instância órfã: ${instanceName}`);
      
      // Importar supabase dinamicamente para evitar problemas de dependência circular
      const { supabase } = await import('@/integrations/supabase/client');
      
      // Atualizar status para 'error' em vez de deletar
      const { error } = await supabase
        .from('whatsapp_connection')
        .update({
          status: 'error',
          error_message: 'Instância não encontrada na Evolution API - Sincronização necessária',
          updated_at: new Date().toISOString()
        })
        .eq('instance_name', instanceName);
      
      if (error) {
        console.error('Erro ao limpar instância órfã:', error);
      } else {
        console.log(`✅ Instância órfã marcada como erro: ${instanceName}`);
      }
    } catch (error) {
      console.error('Erro ao limpar instância órfã:', error);
    }
  }

  /**
   * Verifica o status de conexão de uma instância
   * 
   * Tenta vários endpoints possíveis para diferentes versões da Evolution API
   */
  static async checkConnectionStatus(instanceName: string): Promise<any> {
    try {
      // Primeiro, tenta o endpoint padrão
      return await this.request(`/instance/connectionState/${instanceName}`, 'GET');
    } catch (error) {
      console.log('⚠️ Erro ao verificar status com endpoint padrão, tentando alternativa:', error);
      try {
        // Tenta endpoint alternativo
        return await this.request(`/instance/status/${instanceName}`, 'GET');
      } catch (error2) {
        console.error('❌ Todos os métodos de verificação de status falharam:', error2);
        throw error2;
      }
    }
  }
  
  /**
   * Cria uma nova instância
   * 
   * Baseado na documentação da Evolution API v2.3.0
   */
  static async createInstance(instanceName: string, token: string): Promise<any> {
    try {
      console.log('🔄 Iniciando processo de criação da instância:', instanceName);
      
      // Verificar se a instância já existe
      const exists = await this.instanceExists(instanceName).catch(() => false);
      if (exists) {
        console.log('⚠️ Instância já existe, tentando reiniciar...');
        return await this.restartInstance(instanceName);
      }
      
      // Tentativa 1: Payload com configurações de webhook (para resolver "Invalid integration")
      try {
        console.log('💬 Tentando criar instância com configurações de webhook...');
        
        // Construir URL do webhook
        const webhookUrl = `${EVOLUTION_API_CONFIG.N8N_WEBHOOK_URL}/evolution-api/connection-status/${instanceName}`;
        
        const webhookPayload = {
          instanceName,
          token,
          integration: "WHATSAPP-BAILEYS",
          qrcode: true,
          webhook: webhookUrl,
          webhook_by_events: false,
          webhook_base64: false,
          events: [
            'QRCODE_UPDATED',
            'CONNECTION_UPDATE',
            'MESSAGES_UPSERT',
            'MESSAGES_UPDATE'
          ],
          settings: {
            reject_call: true,
            msg_call: "Desculpe, não posso atender chamadas no momento.",
            groups_ignore: true,
            always_online: true,
            read_messages: true,
            read_status: true
          }
        };
        
        console.log('Payload:', JSON.stringify(webhookPayload, null, 2));
        const response = await this.request('/instance/create', 'POST', webhookPayload);
        console.log('✅ Instância criada com sucesso (com webhook):', response);
        
        return {
          success: true,
          message: 'Instância criada com sucesso',
          instanceName,
          response
        };
      } catch (error) {
        console.log('⚠️ Erro ao criar instância com webhook:', error);
        
        // Tentativa 2: Payload mínimo sem integração ou webhook
        try {
          console.log('💬 Tentando criar instância com payload mínimo...');
          
          const minimalPayload = {
            instanceName,
            token,
            integration: "WHATSAPP-BAILEYS"
          };
          
          console.log('Payload:', JSON.stringify(minimalPayload, null, 2));
          const response = await this.request('/instance/create', 'POST', minimalPayload);
          console.log('✅ Instância criada com sucesso (payload mínimo):', response);
          
          return {
            success: true,
            message: 'Instância criada com sucesso',
            instanceName,
            response
          };
        } catch (error2) {
          console.log('⚠️ Erro ao criar instância com payload mínimo:', error2);
          
          // Tentativa 3: Payload com configurações básicas
          try {
            console.log('💬 Tentando criar instância com configurações básicas...');
            
            const basicPayload = {
              instanceName,
              token,
              integration: "WHATSAPP-BAILEYS",
              qrcode: true,
              settings: {
                reject_call: true,
                msg_call: "Desculpe, não posso atender chamadas no momento.",
                groups_ignore: true,
                always_online: true,
                read_messages: true,
                read_status: true
              }
            };
            
            console.log('Payload:', JSON.stringify(basicPayload, null, 2));
            const response = await this.request('/instance/create', 'POST', basicPayload);
            console.log('✅ Instância criada com sucesso (configurações básicas):', response);
            
            return {
              success: true,
              message: 'Instância criada com sucesso',
              instanceName,
              response
            };
          } catch (error3) {
            console.log('⚠️ Erro ao criar instância com configurações básicas:', error3);
          
            // Tentativa 4: Endpoint alternativo
            try {
              console.log('💬 Tentando criar instância com endpoint alternativo...');
              
              // Tentar com o endpoint init
              const response = await this.request(`/instance/init`, 'POST', { instanceName, integration: "WHATSAPP-BAILEYS" });
              console.log('✅ Instância inicializada com sucesso:', response);
              
              return {
                success: true,
                message: 'Instância inicializada com sucesso',
                instanceName,
                response
              };
            } catch (error4) {
              // Tentativa 5: Endpoint connect
              try {
                console.log('💬 Tentando conectar instância com /instance/connect');
                
                const response = await this.request(`/instance/connect/${instanceName}`, 'POST');
                console.log('✅ Instância conectada com sucesso:', response);
                
                return {
                  success: true,
                  message: 'Instância conectada com sucesso',
                  instanceName,
                  response
                };
              } catch (error5) {
                console.error('❌ Todos os métodos de criação falharam');
                throw new Error(`Não foi possível criar a instância ${instanceName} usando nenhum dos métodos disponíveis`);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('❌ Erro ao criar instância:', error);
      throw error;
    }
  }
  
  /**
   * Verifica se uma instância foi criada com sucesso e está em um estado válido
   * @param instanceName Nome da instância
   * @returns Objeto com resultado da verificação
   */
  private static async verifyInstanceCreation(instanceName: string): Promise<{verified: boolean, state?: any}> {
    try {
      console.log('🔍 Verificando se a instância foi realmente criada...');
      
      // Aguardar um momento para que a instância seja registrada completamente
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Tentar obter o estado da conexão
      const connectionState = await this.checkConnectionStatus(instanceName);
      console.log('💬 Estado da conexão:', connectionState);
      
      return {
        verified: true,
        state: connectionState
      };
    } catch (verifyError) {
      console.warn('⚠️ A instância parece ter sido criada, mas não foi possível verificar:', verifyError);
      return {
        verified: false
      };
    }
  }
  
  /**
   * Reinicia uma instância existente
   * @param instanceName Nome da instância
   * @returns Resultado da operação
   */
  static async restartInstance(instanceName: string): Promise<any> {
    try {
      console.log('🔄 Tentando reiniciar a instância:', instanceName);
      
      // Tentar deslogar a instância primeiro
      try {
        await this.request(`/instance/logout/${instanceName}`, 'POST');
        console.log('💬 Instância deslogada com sucesso');
      } catch (logoutError) {
        console.log('⚠️ Erro ao deslogar instância, continuando com o reinicio:', logoutError);
      }
      
      // Tentar reiniciar usando o endpoint restart
      try {
        const restartResponse = await this.request(`/instance/restart/${instanceName}`, 'POST');
        console.log('✅ Instância reiniciada com sucesso:', restartResponse);
        return {
          success: true,
          message: 'Instância reiniciada com sucesso',
          instanceName,
          response: restartResponse
        };
      } catch (restartError) {
        console.log('⚠️ Erro ao reiniciar com /instance/restart, tentando /instance/start:', restartError);
        
        // Se falhar, tentar iniciar a instância
        const startResponse = await this.request(`/instance/start/${instanceName}`, 'POST');
        console.log('✅ Instância iniciada com sucesso:', startResponse);
        return {
          success: true,
          message: 'Instância iniciada com sucesso',
          instanceName,
          response: startResponse
        };
      }
    } catch (restartError) {
      console.error('❌ Erro ao reiniciar instância:', restartError);
      throw new Error(`Falha ao reiniciar instância ${instanceName}: ${restartError.message}`);
    }
  }
  
  /**
   * Obtém o QR code para uma instância
   * 
   * Baseado na documentação da Evolution API v2.3.0
   */
  static async getQRCode(instanceName: string): Promise<any> {
    try {
      console.log('🔄 Iniciando processo de obtenção do QR code para a instância:', instanceName);
      
      // Verificar se a instância existe de forma mais robusta
      const instanceExists = await this.instanceExists(instanceName);
      console.log('🔍 Resultado da verificação de existência:', instanceExists);
      
      if (!instanceExists) {
        console.log('🔄 Instância não existe, criando nova instância...');
        try {
          const createResult = await this.createInstance(instanceName, instanceName);
          console.log('✅ Nova instância criada:', createResult);
          
          // Aguardar um momento para que a instância seja registrada
          console.log('⏳ Aguardando 3 segundos para registro da nova instância...');
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          // Verificar novamente se a instância foi criada com sucesso
          const instanceExistsAfterCreate = await this.instanceExists(instanceName);
          if (!instanceExistsAfterCreate) {
            throw new Error('Instância foi criada mas não está respondendo');
          }
          console.log('✅ Instância verificada após criação');
        } catch (createError) {
          console.error('❌ Falha ao criar nova instância:', createError);
          throw new Error(`Não foi possível criar a instância ${instanceName}: ${createError.message}`);
        }
      }
      
      // Verificar estado da conexão
      let instanceState = null;
      try {
        instanceState = await this.checkConnectionStatus(instanceName);
        console.log('✅ Estado atual da instância:', instanceState);
        
        // Se a instância estiver conectada, não podemos gerar QR code
        if (instanceState && 
            (instanceState.state === 'CONNECTED' || 
             instanceState.status === 'connected')) {
          console.log('✅ Instância já está conectada, não é possível gerar QR code');
          return { 
            connected: true, 
            message: 'Instância já está conectada',
            state: instanceState
          };
        }
      } catch (statusError) {
        console.log('⚠️ Erro ao verificar estado da instância:', statusError);
      }
      
      // Obter o QR code diretamente - baseado na documentação oficial da Evolution API
      console.log('🔄 Obtendo QR code diretamente da Evolution API...');
      try {
        // Endpoint correto baseado na documentação: GET /instance/connect/{instance}
        console.log('🔄 Tentando obter QR code com GET /instance/connect');
        const qrResponse = await this.request(`/instance/connect/${instanceName}`, 'GET');
        console.log('✅ QR code obtido com sucesso:', qrResponse);
        return qrResponse;
      } catch (connectError) {
        console.log('⚠️ Erro ao obter QR code com /instance/connect, tentando outros endpoints:', connectError);
        // Se falhar, continua com os outros endpoints como fallback
      }
      
      // Aguardar um momento para que a instância inicialize completamente
      console.log('⏳ Aguardando 2 segundos para inicialização completa...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Tentar endpoints alternativos para obter QR code
      console.log('🔄 Tentando endpoints alternativos para QR code...');
      try {
        // Tenta o endpoint /instance/qrcode
        console.log('🔄 Tentando obter QR code com /instance/qrcode');
        return await this.request(`/instance/qrcode/${instanceName}`, 'GET');
      } catch (qrError) {
        console.log('⚠️ Erro ao obter QR code com /instance/qrcode, tentando /instance/status:', qrError);
        try {
          const statusResponse = await this.request(`/instance/status/${instanceName}`, 'GET');
          console.log('💬 Status da instância:', statusResponse);
          
          // Verificar se o status contém o QR code
          if (statusResponse && statusResponse.qrcode) {
            return { qrcode: statusResponse.qrcode };
          }
          
          return statusResponse;
        } catch (statusError) {
          // Verificar se é erro 404 e limpar instância órfã
          if (statusError.message && statusError.message.includes('404')) {
            console.warn('❌ Instância não encontrada - limpando registro órfão');
            await this.cleanOrphanInstance(instanceName);
            throw new Error('Instância não encontrada na Evolution API. Registro foi marcado para sincronização.');
          }
          console.log('⚠️ Erro ao obter status da instância:', statusError);
          throw new Error('Não foi possível obter o QR code por nenhum dos métodos disponíveis');
        }
      }
    } catch (error) {
      console.error('❌ Erro ao obter QR code:', error);
      throw error;
    }
  }
  
  /**
   * Deleta uma instância
   * 
   * Baseado na documentação da Evolution API
   */
  static async deleteInstance(instanceName: string): Promise<any> {
    console.log('🔄 Iniciando processo de deleção da instância:', instanceName);
    
    // Verificar se a instância existe antes de tentar deletá-la
    try {
      try {
        await this.request(`/instance/connectionState/${instanceName}`, 'GET');
      } catch (stateError) {
        // Se não conseguir verificar o estado, tenta verificar o status
        try {
          await this.request(`/instance/status/${instanceName}`, 'GET');
        } catch (statusError) {
          // Se ambos falharem, a instância provavelmente não existe
          console.log('⚠️ A instância parece não existir, retornando sucesso mesmo assim');
          return { success: true, message: 'Instance not found, considered as deleted' };
        }
      }
      
      // Tentar deslogar a instância primeiro (para alguns casos isso é necessário)
      try {
        await this.request(`/instance/logout/${instanceName}`, 'POST');
        console.log('💬 Instância deslogada com sucesso');
      } catch (logoutError) {
        console.log('⚠️ Erro ao deslogar instância, continuando com a deleção:', logoutError);
      }
      
      // Tentar deletar usando o endpoint principal
      try {
        return await this.request(`/instance/delete/${instanceName}`, 'DELETE');
      } catch (deleteError) {
        console.log('⚠️ Erro ao deletar instância com /instance/delete, tentando /instance:', deleteError);
        try {
          return await this.request(`/instance/${instanceName}`, 'DELETE');
        } catch (error2) {
          console.error('❌ Todos os métodos de deleção falharam:', error2);
          throw error2;
        }
      }
    } catch (error) {
      console.error('❌ Erro ao deletar instância:', error);
      throw error;
    }
  }
  
  /**
   * Configura o webhook para uma instância
   */
  static async configureWebhook(instanceName: string, webhookUrl: string, events: string[]): Promise<any> {
    return this.request(`/webhook/set/${instanceName}`, 'POST', {
      url: webhookUrl,
      webhook_by_events: false,
      webhook_base64: false,
      events
    });
  }
}
