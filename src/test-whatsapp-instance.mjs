/**
 * Script de teste para verificar a criação de instância WhatsApp e geração de QR code
 * 
 * Execute com: npm run test:whatsapp
 */

import dotenv from 'dotenv';
dotenv.config();

// Importar diretamente do arquivo fonte
import { EvolutionApiProxy } from './utils/evolutionApiProxy.js';
import { EVOLUTION_API_CONFIG } from './config/evolutionApi.js';

// Função principal de teste
async function testWhatsAppInstance() {
  try {
    console.log('🔄 Iniciando teste de instância WhatsApp');
    console.log('📝 Configurações da Evolution API:');
    console.log(`URL: ${EVOLUTION_API_CONFIG.URL}`);
    console.log(`API Key: ${EVOLUTION_API_CONFIG.KEY.substring(0, 5)}...${EVOLUTION_API_CONFIG.KEY.substring(EVOLUTION_API_CONFIG.KEY.length - 5)}`);
    console.log(`Webhook URL: ${EVOLUTION_API_CONFIG.N8N_WEBHOOK_URL}`);
    
    // Nome da instância para teste
    const instanceName = 'test-instance';
    
    // Verificar se a instância existe
    console.log(`\n🔍 Verificando se a instância '${instanceName}' existe...`);
    const exists = await EvolutionApiProxy.instanceExists(instanceName).catch(() => false);
    console.log(`Instância existe: ${exists}`);
    
    if (exists) {
      // Se existir, verificar o status
      console.log(`\n🔍 Verificando status da instância '${instanceName}'...`);
      try {
        const status = await EvolutionApiProxy.checkConnectionStatus(instanceName);
        console.log('Status da instância:', status);
      } catch (error) {
        console.error('❌ Erro ao verificar status:', error);
      }
    } else {
      // Se não existir, criar a instância
      console.log(`\n🔄 Criando nova instância '${instanceName}'...`);
      try {
        const createResult = await EvolutionApiProxy.createInstance(instanceName, instanceName);
        console.log('Resultado da criação:', createResult);
      } catch (error) {
        console.error('❌ Erro ao criar instância:', error);
      }
    }
    
    // Gerar QR code
    console.log(`\n🔄 Gerando QR code para a instância '${instanceName}'...`);
    try {
      const qrResult = await EvolutionApiProxy.getQRCode(instanceName);
      console.log('Resultado da geração de QR code:');
      
      // Verificar se o QR code foi gerado
      if (qrResult.qrcode) {
        console.log('✅ QR code gerado com sucesso!');
        console.log('Base64 QR code (primeiros 100 caracteres):', qrResult.qrcode.substring(0, 100) + '...');
      } else if (qrResult.connected) {
        console.log('✅ Instância já está conectada, não é necessário QR code');
      } else {
        console.log('⚠️ QR code não encontrado na resposta:', qrResult);
      }
    } catch (error) {
      console.error('❌ Erro ao gerar QR code:', error);
    }
    
    console.log('\n✅ Teste concluído!');
  } catch (error) {
    console.error('❌ Erro geral no teste:', error);
  }
}

// Executar o teste
testWhatsAppInstance();
