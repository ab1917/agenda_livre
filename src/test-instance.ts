// Carregar variáveis de ambiente do arquivo .env
import * as dotenv from 'dotenv';
dotenv.config();

// Verificar se as variáveis de ambiente necessárias estão definidas
if (!process.env.VITE_SUPABASE_URL) {
  throw new Error('VITE_SUPABASE_URL environment variable is required');
}
if (!process.env.VITE_SUPABASE_ANON_KEY) {
  throw new Error('VITE_SUPABASE_ANON_KEY environment variable is required');
}
if (!process.env.VITE_EVOLUTION_API_URL) {
  throw new Error('VITE_EVOLUTION_API_URL environment variable is required');
}
if (!process.env.VITE_EVOLUTION_API_KEY) {
  throw new Error('VITE_EVOLUTION_API_KEY environment variable is required');
}

// Agora importamos os módulos que dependem das variáveis de ambiente
import { WhatsAppInstanceManager } from './utils/whatsappInstanceManager';
import { EvolutionApiProxy } from './utils/evolutionApiProxy';
import { v4 as uuidv4 } from 'uuid';

/**
 * Script para testar a criação e exclusão de instâncias WhatsApp
 */
async function testInstanceCreation() {
  try {
    console.log('🧪 Iniciando teste de criação de instância WhatsApp');
    console.log('🔑 Usando Evolution API URL:', process.env.VITE_EVOLUTION_API_URL);
    
    // Gerar ID único para o teste
    const testId = uuidv4().replace(/-/g, '');
    const professionalId = testId.substring(0, 8) + '-' + testId.substring(8, 12) + '-' + 
                          testId.substring(12, 16) + '-' + testId.substring(16, 20) + '-' + 
                          testId.substring(20);
    
    console.log('🆔 ID de teste gerado:', professionalId);
    
    // Testar conexão com a Evolution API
    try {
      console.log('🔄 Testando conexão com a Evolution API...');
      await EvolutionApiProxy.request('/instance/list', 'GET');
      console.log('✅ Conexão com a Evolution API estabelecida com sucesso');
    } catch (apiError) {
      console.error('❌ Erro ao conectar com a Evolution API:', apiError);
      return;
    }
    
    // Criar instância
    console.log('🔄 Criando instância...');
    const createResult = await WhatsAppInstanceManager.createInstance({
      professionalId,
      professionalName: 'Teste Automatizado'
    });
    
    console.log('📊 Resultado da criação:', JSON.stringify(createResult, null, 2));
    
    if (createResult.success) {
      console.log('✅ Instância criada com sucesso:', createResult.instanceName);
      console.log('🔍 QR Code:', createResult.qrCode ? 'Obtido com sucesso' : 'Não disponível');
      
      // Aguardar um momento antes de deletar
      console.log('⏳ Aguardando 5 segundos antes de deletar a instância...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Deletar instância
      console.log('🔄 Deletando instância...');
      const deleteResult = await WhatsAppInstanceManager.deleteInstance(createResult.instanceName);
      
      console.log('📊 Resultado da exclusão:', deleteResult);
      
      if (deleteResult) {
        console.log('✅ Instância deletada com sucesso');
      } else {
        console.log('❌ Falha ao deletar instância');
      }
    } else {
      console.error('❌ Falha ao criar instância:', createResult.error);
    }
    
    console.log('🏁 Teste concluído');
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

// Executar o teste
testInstanceCreation();
