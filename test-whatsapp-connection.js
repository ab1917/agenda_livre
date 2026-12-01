// Script de teste para verificar a conexão WhatsApp
// Este script testa se o QR code está sendo obtido corretamente

const EVOLUTION_API_CONFIG = {
  URL: 'https://evo.ab7digital.com.br',
  KEY: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
};

const instanceName = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';

async function testEvolutionAPI() {
  console.log('🔄 Testando conexão com Evolution API...');
  
  try {
    // Teste 1: Verificar se a instância existe
    console.log('\n1. Verificando se a instância existe...');
    const statusResponse = await fetch(`${EVOLUTION_API_CONFIG.URL}/instance/connectionState/${instanceName}`, {
      method: 'GET',
      headers: {
        'apikey': EVOLUTION_API_CONFIG.KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (statusResponse.ok) {
      const statusData = await statusResponse.json();
      console.log('✅ Status da instância:', statusData);
    } else {
      console.log('❌ Erro ao verificar status:', statusResponse.status, statusResponse.statusText);
    }
    
    // Teste 2: Obter QR Code
    console.log('\n2. Obtendo QR Code...');
    const qrResponse = await fetch(`${EVOLUTION_API_CONFIG.URL}/instance/connect/${instanceName}`, {
      method: 'GET',
      headers: {
        'apikey': EVOLUTION_API_CONFIG.KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (qrResponse.ok) {
      const qrData = await qrResponse.json();
      console.log('✅ QR Code obtido com sucesso!');
      console.log('📱 Dados do QR:', {
        hasCode: !!qrData.code,
        hasBase64: !!qrData.base64,
        hasPairingCode: !!qrData.pairingCode,
        base64Length: qrData.base64 ? qrData.base64.length : 0
      });
      
      if (qrData.base64) {
        console.log('✅ QR Code base64 disponível:', qrData.base64.substring(0, 100) + '...');
      }
    } else {
      console.log('❌ Erro ao obter QR Code:', qrResponse.status, qrResponse.statusText);
      const errorText = await qrResponse.text();
      console.log('❌ Detalhes do erro:', errorText);
    }
    
    // Teste 3: Listar todas as instâncias
    console.log('\n3. Listando todas as instâncias...');
    const instancesResponse = await fetch(`${EVOLUTION_API_CONFIG.URL}/instance/fetchInstances`, {
      method: 'GET',
      headers: {
        'apikey': EVOLUTION_API_CONFIG.KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (instancesResponse.ok) {
      const instancesData = await instancesResponse.json();
      console.log('✅ Instâncias encontradas:', instancesData.length);
      
      const targetInstance = instancesData.find(inst => 
        inst.name === instanceName || 
        inst.instanceName === instanceName
      );
      
      if (targetInstance) {
        console.log('✅ Instância alvo encontrada:', {
          name: targetInstance.name,
          connectionStatus: targetInstance.connectionStatus,
          ownerJid: targetInstance.ownerJid,
          profileName: targetInstance.profileName
        });
      } else {
        console.log('❌ Instância alvo não encontrada na lista');
      }
    } else {
      console.log('❌ Erro ao listar instâncias:', instancesResponse.status, instancesResponse.statusText);
    }
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

// Executar o teste
testEvolutionAPI();