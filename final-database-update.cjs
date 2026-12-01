#!/usr/bin/env node

// Script final para atualizar diretamente o banco de dados
// Foco na atualização da tabela whatsapp_connection

const CONFIG = {
  EVOLUTION: {
    baseUrl: 'https://evo.ab7digital.com.br',
    apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  SUPABASE: {
    url: 'https://oujlbmfqsgwsxddgualz.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'
  }
};

const TARGET_INSTANCE = 'agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee';

async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, options);
    let data;
    try {
      data = await response.json();
    } catch {
      data = await response.text();
    }
    return { status: response.status, data };
  } catch (error) {
    return { status: 0, error: error.message };
  }
}

async function getEvolutionConnectionStatus() {
  console.log('🔍 === OBTENDO STATUS DA EVOLUTION API ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/instance/connectionState/${TARGET_INSTANCE}`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Status obtido com sucesso');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return result.data;
  } else {
    console.log('❌ Erro ao obter status:', result.data || result.error);
    return null;
  }
}

async function getQRCode() {
  console.log('\n🔍 === OBTENDO QR CODE ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/instance/qrcode/${TARGET_INSTANCE}`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ QR Code obtido com sucesso');
    return result.data;
  } else {
    console.log('❌ Erro ao obter QR Code:', result.data || result.error);
    return null;
  }
}

async function updateWhatsAppConnection(connectionData, qrData) {
  console.log('\n🔧 === ATUALIZANDO TABELA WHATSAPP_CONNECTION ===');
  
  // Determinar status baseado nos dados
  let status = 'disconnected';
  let phoneNumber = null;
  let phoneConnected = false;
  let qrCode = null;
  
  if (connectionData) {
    const state = connectionData.instance?.state || connectionData.state;
    
    switch (state) {
      case 'open':
        status = 'connected';
        phoneConnected = true;
        phoneNumber = connectionData.instance?.key?.remoteJid || null;
        break;
      case 'connecting':
        status = 'connecting';
        break;
      case 'close':
        status = 'disconnected';
        break;
      default:
        status = 'qr_ready';
    }
  }
  
  if (qrData && qrData.qrcode) {
    qrCode = qrData.qrcode;
    if (status === 'disconnected') {
      status = 'qr_ready';
    }
  }
  
  const updateData = {
    status: status,
    phone_number: phoneNumber,
    phone_connected: phoneConnected,
    qr_code: qrCode,
    last_connected_at: phoneConnected ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
    error_message: null
  };
  
  console.log('📊 Dados para atualização:', JSON.stringify(updateData, null, 2));
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection`;
  const options = {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'apikey': CONFIG.SUPABASE.anonKey,
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`,
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(updateData)
  };
  
  const urlWithFilter = `${url}?instance_name=eq.${TARGET_INSTANCE}`;
  
  const result = await makeRequest(urlWithFilter, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Tabela whatsapp_connection atualizada com sucesso');
    console.log('📊 Dados atualizados:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro ao atualizar tabela:', result.data || result.error);
    return false;
  }
}

async function verifyDatabaseConnection() {
  console.log('\n🔍 === VERIFICANDO CONEXÃO NO BANCO ===');
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection?instance_name=eq.${TARGET_INSTANCE}&select=*`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.SUPABASE.anonKey,
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Dados recuperados do banco');
    console.log('📊 Registro atual:', JSON.stringify(result.data, null, 2));
    return result.data;
  } else {
    console.log('❌ Erro ao verificar banco:', result.data || result.error);
    return null;
  }
}

async function updateProfessionalAssociation() {
  console.log('\n🔧 === VERIFICANDO ASSOCIAÇÃO COM PROFISSIONAL ===');
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/professionals?evolution_instance_id=eq.${TARGET_INSTANCE}&select=*`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.SUPABASE.anonKey,
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200 && result.data.length > 0) {
    console.log('✅ Profissional já associado');
    console.log('📊 Profissional:', JSON.stringify(result.data[0], null, 2));
    return true;
  } else {
    console.log('⚠️  Nenhum profissional associado à instância');
    
    // Tentar associar à Alanna Sampaio
    const professionalId = '9aadf839-fbc8-4805-8774-5df8a007e9b7';
    const updateUrl = `${CONFIG.SUPABASE.url}/rest/v1/professionals`;
    const updateOptions = {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'apikey': CONFIG.SUPABASE.anonKey,
        'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        evolution_instance_id: TARGET_INSTANCE
      })
    };
    
    const updateUrlWithFilter = `${updateUrl}?id=eq.${professionalId}`;
    const updateResult = await makeRequest(updateUrlWithFilter, updateOptions);
    
    if (updateResult.status === 200) {
      console.log('✅ Profissional associado com sucesso');
      return true;
    } else {
      console.log('❌ Erro ao associar profissional:', updateResult.data || updateResult.error);
      return false;
    }
  }
}

async function main() {
  console.log('🚀 === ATUALIZAÇÃO FINAL DO BANCO DE DADOS ===');
  console.log(`🎯 Instância: ${TARGET_INSTANCE}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}\n`);
  
  const results = {
    evolutionStatus: false,
    qrCode: false,
    databaseUpdate: false,
    databaseVerification: false,
    professionalAssociation: false
  };
  
  // 1. Obter status da Evolution API
  const connectionData = await getEvolutionConnectionStatus();
  results.evolutionStatus = connectionData !== null;
  
  // 2. Obter QR Code
  const qrData = await getQRCode();
  results.qrCode = qrData !== null;
  
  // 3. Atualizar tabela whatsapp_connection
  results.databaseUpdate = await updateWhatsAppConnection(connectionData, qrData);
  
  // 4. Verificar dados no banco
  const dbData = await verifyDatabaseConnection();
  results.databaseVerification = dbData !== null;
  
  // 5. Verificar/atualizar associação com profissional
  results.professionalAssociation = await updateProfessionalAssociation();
  
  // Resumo
  console.log('\n📊 === RESUMO FINAL ===');
  console.log(`Status Evolution API: ${results.evolutionStatus ? '✅' : '❌'}`);
  console.log(`QR Code: ${results.qrCode ? '✅' : '❌'}`);
  console.log(`Atualização Banco: ${results.databaseUpdate ? '✅' : '❌'}`);
  console.log(`Verificação Banco: ${results.databaseVerification ? '✅' : '❌'}`);
  console.log(`Associação Profissional: ${results.professionalAssociation ? '✅' : '❌'}`);
  
  const successCount = Object.values(results).filter(Boolean).length;
  const totalCount = Object.keys(results).length;
  
  console.log(`\n🎯 Taxa de sucesso: ${successCount}/${totalCount} (${Math.round(successCount/totalCount*100)}%)`);
  
  if (successCount >= 4) {
    console.log('\n🎉 Banco de dados atualizado com sucesso!');
    console.log('✅ Conexão Evolution API <-> Banco de Dados estabelecida');
    console.log('📱 Tabela whatsapp_connection sincronizada');
  } else {
    console.log('\n⚠️  Algumas atualizações falharam.');
  }
  
  console.log('\n📋 === STATUS FINAL ===');
  if (connectionData) {
    const state = connectionData.instance?.state || connectionData.state;
    console.log(`🔗 Estado da conexão: ${state}`);
    
    if (state === 'open') {
      console.log('✅ WhatsApp conectado e funcionando');
    } else if (state === 'close') {
      console.log('📱 WhatsApp desconectado - necessário escanear QR Code');
    } else {
      console.log('⏳ WhatsApp em processo de conexão');
    }
  }
  
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);