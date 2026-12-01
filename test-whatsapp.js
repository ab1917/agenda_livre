/**
 * Script de teste simples para verificar a integração com a Evolution API
 * Este script usa fetch diretamente para testar os endpoints da API
 */

// Carregar variáveis de ambiente
import 'dotenv/config';

// URL base da Evolution API
const EVOLUTION_API_URL = process.env.VITE_EVOLUTION_API_URL || 'http://localhost:8080';
const EVOLUTION_API_KEY = process.env.VITE_EVOLUTION_API_KEY || '';
const WEBHOOK_URL = process.env.VITE_N8N_WEBHOOK_URL || '';
const WEBHOOK_AUTH_TOKEN = process.env.VITE_N8N_WEBHOOK_AUTH_TOKEN || '';

// Nome da instância para teste
const instanceName = 'test-instance';

// Função para fazer requisições à API
async function request(endpoint, method = 'GET', body = null) {
  const url = `${EVOLUTION_API_URL}${endpoint}`;
  
  console.log(`Fazendo requisição para: ${url}`);
  console.log(`Método: ${method}`);
  if (body) console.log(`Corpo: ${JSON.stringify(body)}`);
  
  const headers = {
    'apikey': EVOLUTION_API_KEY,
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
  
  const options = {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  };
  
  try {
    const response = await fetch(url, options);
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
      return data;
    } else {
      const text = await response.text();
      console.log('Resposta recebida (texto):', text);
      return text;
    }
  } catch (error) {
    console.error('Erro ao fazer requisição:', error);
    throw error;
  }
}

// Verificar se a instância existe
async function instanceExists(instanceName) {
  try {
    await request(`/instance/connectionState/${instanceName}`, 'GET');
    return true;
  } catch (error) {
    console.log('ℹ️ Instância não existe:', error.message);
    return false;
  }
}

// Criar uma instância
async function createInstance(instanceName) {
  // Payload simplificado para evitar erros de integração
  const payload = {
    instanceName: instanceName,
    token: instanceName,
    qrcode: true,
    webhook: WEBHOOK_URL ? {
      url: WEBHOOK_URL,
      autoDownload: false,
      uploadS3: false,
      events: [
        "messages.upsert",
        "messages.update",
        "messages.delete",
        "connection.update"
      ],
      webhook_by_events: false,
      webhook_base64: false
    } : null,
    settings: {
      reject_call: true,
      msg_call: "Desculpe, não posso atender chamadas no momento.",
      groups_ignore: true,
      always_online: true,
      read_messages: true,
      read_status: true
    }
    // Removida a seção de integração que estava causando o erro
  };

  try {
    return await request(`/instance/create`, 'POST', payload);
  } catch (error) {
    console.error('Erro ao criar instância:', error);
    // Tentar com payload simplificado
    try {
      console.log('Tentando com payload simplificado...');
      const simplePayload = {
        instanceName: instanceName,
        token: instanceName,
        qrcode: true
      };
      return await request(`/instance/create`, 'POST', simplePayload);
    } catch (error2) {
      console.error('Erro ao criar instância com payload simplificado:', error2);
      throw error2;
    }
  }
}

// Obter QR code
async function getQRCode(instanceName) {
  try {
    // Iniciar sessão
    try {
      await request(`/instance/connect/${instanceName}`, 'POST');
    } catch (error) {
      console.log('Erro ao conectar, tentando inicializar...');
      try {
        await request(`/instance/init/${instanceName}`, 'POST');
      } catch (error2) {
        console.log('Erro ao inicializar, tentando iniciar...');
        await request(`/instance/start/${instanceName}`, 'POST');
      }
    }
    
    // Aguardar inicialização
    console.log('Aguardando 2 segundos para inicialização...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Tentar obter QR code
    try {
      return await request(`/instance/qr/${instanceName}`, 'GET');
    } catch (error) {
      console.log('Erro ao obter QR code, tentando endpoint alternativo...');
      try {
        return await request(`/instance/qrcode/${instanceName}`, 'GET');
      } catch (error2) {
        console.log('Erro ao obter QR code, tentando outro endpoint...');
        try {
          return await request(`/instance/fetchQR/${instanceName}`, 'GET');
        } catch (error3) {
          console.log('Erro ao obter QR code, tentando status...');
          const status = await request(`/instance/status/${instanceName}`, 'GET');
          if (status && status.qrcode) {
            return { qrcode: status.qrcode };
          }
          return status;
        }
      }
    }
  } catch (error) {
    console.error('Erro ao obter QR code:', error);
    throw error;
  }
}

// Função principal de teste
async function runTest() {
  console.log('🔄 Iniciando teste de instância WhatsApp');
  console.log('📝 Configurações:');
  console.log(`URL: ${EVOLUTION_API_URL}`);
  console.log(`API Key: ${EVOLUTION_API_KEY.substring(0, 5)}...${EVOLUTION_API_KEY.substring(EVOLUTION_API_KEY.length - 5)}`);
  console.log(`Webhook URL: ${WEBHOOK_URL}`);
  
  try {
    // Verificar se a instância existe
    console.log(`\n🔍 Verificando se a instância '${instanceName}' existe...`);
    const exists = await instanceExists(instanceName);
    console.log(`Instância existe: ${exists}`);
    
    if (!exists) {
      // Criar instância
      console.log(`\n🔄 Criando instância '${instanceName}'...`);
      const createResult = await createInstance(instanceName);
      console.log('Resultado da criação:', createResult);
    }
    
    // Gerar QR code
    console.log(`\n🔄 Gerando QR code para a instância '${instanceName}'...`);
    const qrResult = await getQRCode(instanceName);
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
    
    console.log('\n✅ Teste concluído!');
  } catch (error) {
    console.error('❌ Erro geral no teste:', error);
  }
}

// Executar o teste
runTest();
