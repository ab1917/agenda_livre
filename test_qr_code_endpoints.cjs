const fetch = require('node-fetch');
require('dotenv').config();

// Configurações da Evolution API (baseadas nos arquivos funcionais)
const EVOLUTION_CONFIG = {
  baseUrl: 'https://evo.ab7digital.com.br',
  apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj', // Chave que funciona nos testes
  timeout: 10000
};

// Instância de teste
const TEST_INSTANCE = 'prof_cfa132bd_c693_44ab_9ea0_f9bcb715cdcd'; // Uma das instâncias que existem

console.log('🔧 Teste Específico - Endpoints QR Code Evolution API (Corrigido)');
console.log('='.repeat(60));

async function testQRCodeEndpoints() {
  console.log('\n📱 Testando endpoints de QR Code...');
  console.log(`   Instância: ${TEST_INSTANCE}`);
  console.log(`   API Key: ${EVOLUTION_CONFIG.apiKey.substring(0, 10)}...`);
  
  // Lista de endpoints para testar (baseados na documentação encontrada)
  const endpoints = [
    {
      name: 'Manager - Fetch Instances',
      url: `/manager/fetchInstances`,
      method: 'GET',
      description: 'Lista todas as instâncias disponíveis'
    },
    {
      name: 'Instance - Connection State',
      url: `/instance/connectionState/${TEST_INSTANCE}`,
      method: 'GET',
      description: 'Verifica estado da conexão da instância'
    },
    {
      name: 'Instance - Find by Name',
      url: `/instance/fetchInstances?instanceName=${TEST_INSTANCE}`,
      method: 'GET',
      description: 'Busca instância específica por nome'
    },
    {
      name: 'Instance - Connect (Gerar QR)',
      url: `/instance/connect/${TEST_INSTANCE}`,
      method: 'GET',
      description: 'Conecta instância e gera QR code'
    },
    {
      name: 'Instance - Restart',
      url: `/instance/restart/${TEST_INSTANCE}`,
      method: 'PUT',
      description: 'Reinicia instância para gerar novo QR'
    }
  ];
  
  for (const endpoint of endpoints) {
    console.log(`\n🔄 Testando: ${endpoint.name}`);
    console.log(`   URL: ${EVOLUTION_CONFIG.baseUrl}${endpoint.url}`);
    console.log(`   Método: ${endpoint.method}`);
    console.log(`   Descrição: ${endpoint.description}`);
    
    try {
      const response = await fetch(`${EVOLUTION_CONFIG.baseUrl}${endpoint.url}`, {
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
          'apikey': EVOLUTION_CONFIG.apiKey,
          'Accept': 'application/json'
        }
      });
      
      console.log(`   📊 Status: ${response.status} ${response.statusText}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log(`   ✅ Resposta recebida`);
        
        // Verificar se contém QR code
        const qrFields = ['qrcode', 'base64', 'qr', 'code', 'pairingCode'];
        let qrFound = false;
        
        // Função recursiva para buscar QR code em objetos aninhados
        function findQRCode(obj, path = '') {
          if (typeof obj !== 'object' || obj === null) return false;
          
          for (const [key, value] of Object.entries(obj)) {
            const currentPath = path ? `${path}.${key}` : key;
            
            if (qrFields.includes(key.toLowerCase()) && value) {
              console.log(`   📱 QR Code encontrado em '${currentPath}'`);
              console.log(`   📏 Tamanho: ${String(value).length} caracteres`);
              console.log(`   🔍 Início: ${String(value).substring(0, 50)}...`);
              return true;
            }
            
            if (typeof value === 'object' && value !== null) {
              if (findQRCode(value, currentPath)) {
                return true;
              }
            }
          }
          return false;
        }
        
        qrFound = findQRCode(data);
        
        if (!qrFound) {
          console.log(`   ⚠️ QR Code não encontrado`);
          console.log(`   📋 Estrutura da resposta:`);
          console.log(`   ${JSON.stringify(data, null, 2)}`);
        }
        
      } else {
        const errorText = await response.text();
        console.log(`   ❌ Erro: ${errorText}`);
      }
      
    } catch (error) {
      console.log(`   ❌ Erro na requisição: ${error.message}`);
    }
    
    // Pausa entre requisições
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

// Executar os testes
async function main() {
  try {
    await testQRCodeEndpoints();
    console.log('\n✅ Testes concluídos!');
  } catch (error) {
    console.error('❌ Erro durante os testes:', error);
  }
}

main();