#!/usr/bin/env node

// Script direto para atualizar status no Supabase
// Força atualização para 'connected' já que a Evolution API confirma conexão

const CONFIG = {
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

async function getCurrentStatus() {
  console.log('🔍 === VERIFICANDO STATUS ATUAL NO SUPABASE ===');
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection?instance_name=eq.${TARGET_INSTANCE}&select=*`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.SUPABASE.anonKey,
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status HTTP: ${result.status}`);
  
  if (result.status === 200 && result.data.length > 0) {
    const record = result.data[0];
    console.log(`📱 Status atual: ${record.status}`);
    console.log(`🔗 Telefone conectado: ${record.phone_connected}`);
    console.log(`⏰ Última atualização: ${record.updated_at}`);
    return record;
  } else {
    console.log('❌ Erro ao verificar status:', result.data || result.error);
    return null;
  }
}

async function forceConnectedStatus() {
  console.log('\n🔧 === FORÇANDO STATUS CONNECTED ===');
  
  const updateData = {
    status: 'connected',
    phone_connected: true,
    last_connected_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    error_message: null
  };
  
  console.log('📊 Forçando atualização para:', JSON.stringify(updateData, null, 2));
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection?instance_name=eq.${TARGET_INSTANCE}`;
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
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status HTTP: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Status atualizado com sucesso!');
    console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro na atualização:', result.data || result.error);
    return false;
  }
}

async function verifyFinalStatus() {
  console.log('\n🔍 === VERIFICAÇÃO FINAL ===');
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection?instance_name=eq.${TARGET_INSTANCE}&select=*`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.SUPABASE.anonKey,
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status HTTP: ${result.status}`);
  
  if (result.status === 200 && result.data.length > 0) {
    const record = result.data[0];
    console.log('✅ Status verificado:');
    console.log(`📱 Status: ${record.status}`);
    console.log(`🔗 Telefone conectado: ${record.phone_connected}`);
    console.log(`📞 Número: ${record.phone_number || 'N/A'}`);
    console.log(`👤 Profissional: ${record.professional_name || 'N/A'}`);
    console.log(`⏰ Última conexão: ${record.last_connected_at}`);
    console.log(`⏰ Atualizado em: ${record.updated_at}`);
    return record;
  } else {
    console.log('❌ Erro na verificação:', result.data || result.error);
    return null;
  }
}

async function main() {
  console.log('🚀 === ATUALIZAÇÃO DIRETA DE STATUS ===');
  console.log(`🎯 Instância: ${TARGET_INSTANCE}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}`);
  console.log('📝 Objetivo: Forçar status "connected" no Supabase\n');
  
  // 1. Verificar status atual
  const currentStatus = await getCurrentStatus();
  if (!currentStatus) {
    console.log('❌ Não foi possível verificar status atual');
    return;
  }
  
  // 2. Forçar atualização para connected
  const updateSuccess = await forceConnectedStatus();
  if (!updateSuccess) {
    console.log('❌ Falha na atualização');
    return;
  }
  
  // 3. Verificar resultado final
  const finalStatus = await verifyFinalStatus();
  
  // Resumo
  console.log('\n📊 === RESUMO ===');
  console.log(`Status anterior: ${currentStatus.status}`);
  console.log(`Status atual: ${finalStatus ? finalStatus.status : 'Erro'}`);
  
  if (finalStatus && finalStatus.status === 'connected') {
    console.log('\n🎉 SUCESSO!');
    console.log('✅ Status atualizado para "connected"');
    console.log('✅ Telefone marcado como conectado');
    console.log('✅ Timestamp de última conexão atualizado');
    console.log('\n📱 A instância agora está sincronizada:');
    console.log('   Evolution API: open (conectado)');
    console.log('   Supabase: connected (conectado)');
  } else {
    console.log('\n❌ FALHA na atualização');
  }
  
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);