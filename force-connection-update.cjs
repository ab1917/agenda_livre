#!/usr/bin/env node

// Script para forçar atualização do status da conexão no Supabase
// A instância está conectada na Evolution API mas não reflete no banco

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

async function getEvolutionStatus() {
  console.log('🔍 === VERIFICANDO STATUS NA EVOLUTION API ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/instance/connectionState/${TARGET_INSTANCE}`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status HTTP: ${result.status}`);
  
  if (result.status === 200) {
    const state = result.data.instance?.state || result.data.state;
    console.log(`🔗 Estado da conexão: ${state}`);
    console.log('📊 Dados completos:', JSON.stringify(result.data, null, 2));
    return { state, data: result.data };
  } else {
    console.log('❌ Erro ao obter status:', result.data || result.error);
    return null;
  }
}

async function getInstanceInfo() {
  console.log('\n🔍 === OBTENDO INFORMAÇÕES DA INSTÂNCIA ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/instance/fetchInstances`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status HTTP: ${result.status}`);
  
  if (result.status === 200) {
    const instances = result.data;
    const targetInstance = instances.find(inst => inst.instanceName === TARGET_INSTANCE);
    
    if (targetInstance) {
      console.log('✅ Instância encontrada na lista');
      console.log('📊 Dados da instância:', JSON.stringify(targetInstance, null, 2));
      return targetInstance;
    } else {
      console.log('⚠️  Instância não encontrada na lista');
      console.log('📋 Instâncias disponíveis:', instances.map(i => i.instanceName));
      return null;
    }
  } else {
    console.log('❌ Erro ao obter instâncias:', result.data || result.error);
    return null;
  }
}

async function forceUpdateSupabase(evolutionData) {
  console.log('\n🔧 === FORÇANDO ATUALIZAÇÃO NO SUPABASE ===');
  
  // Determinar dados baseado no status da Evolution
  const state = evolutionData.state;
  let updateData = {
    updated_at: new Date().toISOString()
  };
  
  // Mapear status da Evolution para o Supabase
  switch (state) {
    case 'open':
      updateData.status = 'connected';
      updateData.phone_connected = true;
      updateData.last_connected_at = new Date().toISOString();
      updateData.error_message = null;
      
      // Tentar extrair número do telefone se disponível
      if (evolutionData.data.instance?.key?.remoteJid) {
        updateData.phone_number = evolutionData.data.instance.key.remoteJid;
      }
      
      // Tentar extrair nome do perfil se disponível
      if (evolutionData.data.instance?.profileName) {
        updateData.profile_name = evolutionData.data.instance.profileName;
      }
      
      console.log('📱 Status: CONECTADO - Atualizando para connected');
      break;
      
    case 'connecting':
      updateData.status = 'connecting';
      updateData.phone_connected = false;
      console.log('⏳ Status: CONECTANDO - Atualizando para connecting');
      break;
      
    case 'close':
      updateData.status = 'disconnected';
      updateData.phone_connected = false;
      updateData.phone_number = null;
      updateData.profile_name = null;
      console.log('❌ Status: DESCONECTADO - Atualizando para disconnected');
      break;
      
    default:
      updateData.status = 'qr_ready';
      updateData.phone_connected = false;
      console.log('🔄 Status: OUTRO - Mantendo como qr_ready');
  }
  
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
  console.log(`📡 Status HTTP: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Supabase atualizado com sucesso!');
    console.log('📊 Dados atualizados:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro ao atualizar Supabase:', result.data || result.error);
    return false;
  }
}

async function verifyUpdate() {
  console.log('\n🔍 === VERIFICANDO ATUALIZAÇÃO ===');
  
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
    console.log('✅ Registro encontrado no Supabase');
    console.log(`📱 Status atual: ${record.status}`);
    console.log(`🔗 Telefone conectado: ${record.phone_connected}`);
    console.log(`📞 Número: ${record.phone_number || 'N/A'}`);
    console.log(`👤 Nome do perfil: ${record.profile_name || 'N/A'}`);
    console.log(`⏰ Última atualização: ${record.updated_at}`);
    return record;
  } else {
    console.log('❌ Erro ao verificar registro:', result.data || result.error);
    return null;
  }
}

async function main() {
  console.log('🚀 === FORÇANDO SINCRONIZAÇÃO EVOLUTION -> SUPABASE ===');
  console.log(`🎯 Instância: ${TARGET_INSTANCE}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}\n`);
  
  // 1. Verificar status na Evolution API
  const evolutionStatus = await getEvolutionStatus();
  if (!evolutionStatus) {
    console.log('❌ Não foi possível obter status da Evolution API');
    return;
  }
  
  // 2. Obter informações detalhadas da instância
  const instanceInfo = await getInstanceInfo();
  
  // 3. Forçar atualização no Supabase
  const updateSuccess = await forceUpdateSupabase(evolutionStatus);
  if (!updateSuccess) {
    console.log('❌ Falha na atualização do Supabase');
    return;
  }
  
  // 4. Verificar se a atualização foi aplicada
  const verification = await verifyUpdate();
  
  // Resumo final
  console.log('\n📊 === RESUMO DA SINCRONIZAÇÃO ===');
  console.log(`Evolution API: ${evolutionStatus.state}`);
  console.log(`Supabase: ${verification ? verification.status : 'Erro'}`);
  
  if (verification && evolutionStatus.state === 'open' && verification.status === 'connected') {
    console.log('\n🎉 SINCRONIZAÇÃO CONCLUÍDA COM SUCESSO!');
    console.log('✅ A instância está conectada na Evolution API');
    console.log('✅ O status foi atualizado no Supabase para "connected"');
    console.log('✅ Sistema totalmente sincronizado');
  } else if (verification) {
    console.log('\n✅ Sincronização realizada');
    console.log(`📱 Status atual: Evolution(${evolutionStatus.state}) -> Supabase(${verification.status})`);
  } else {
    console.log('\n❌ Falha na sincronização');
  }
  
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);