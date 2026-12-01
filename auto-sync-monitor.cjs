#!/usr/bin/env node

// Sistema Automatizado de Monitoramento e Sincronização
// Evolution API <-> Supabase
// Execução contínua com verificações periódicas

const CONFIG = {
  EVOLUTION: {
    baseUrl: 'https://evo.ab7digital.com.br',
    apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  SUPABASE: {
    url: 'https://oujlbmfqsgwsxddgualz.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18',
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY
  },
  MONITORING: {
    // Intervalo de verificação em minutos
    checkInterval: 5,
    // Intervalo de sincronização forçada em horas
    forceSyncInterval: 1,
    // Máximo de tentativas de reconexão
    maxRetries: 3,
    // Webhook para notificações (opcional)
    notificationWebhook: null
  }
};

const TARGET_INSTANCE = 'agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee';

// Estado do monitor
const monitorState = {
  isRunning: false,
  lastCheck: null,
  lastSync: null,
  consecutiveErrors: 0,
  totalChecks: 0,
  totalSyncs: 0,
  startTime: new Date()
};

// Função para fazer requisições HTTP
async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.text();
    let jsonData;
    try {
      jsonData = JSON.parse(data);
    } catch {
      jsonData = data;
    }

    return {
      success: response.ok,
      status: response.status,
      data: jsonData
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Obter status da Evolution API
async function getEvolutionStatus() {
  console.log('🔍 Verificando status na Evolution API...');
  
  const result = await makeRequest(
    `${CONFIG.EVOLUTION.baseUrl}/instance/connectionState/${TARGET_INSTANCE}`,
    {
      method: 'GET',
      headers: {
        'apikey': CONFIG.EVOLUTION.apiKey
      }
    }
  );

  if (result.success && result.data) {
    console.log(`📱 Evolution API Status: ${result.data.state}`);
    return {
      state: result.data.state,
      instance: result.data.instance || {},
      timestamp: new Date().toISOString()
    };
  }

  console.log('❌ Erro ao obter status da Evolution API:', result.error || result.status);
  return null;
}

// Obter status do Supabase
async function getSupabaseStatus() {
  console.log('🔍 Verificando status no Supabase...');
  
  const result = await makeRequest(
    `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection?instance_id=eq.${TARGET_INSTANCE}&select=*`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`,
        'apikey': CONFIG.SUPABASE.anonKey
      }
    }
  );

  if (result.success && result.data && result.data.length > 0) {
    const record = result.data[0];
    console.log(`💾 Supabase Status: ${record.status} (phone_connected: ${record.phone_connected})`);
    return record;
  }

  console.log('❌ Erro ao obter status do Supabase:', result.error || result.status);
  return null;
}

// Sincronizar status (Evolution -> Supabase)
async function syncStatus(evolutionStatus, supabaseStatus) {
  if (!evolutionStatus || !supabaseStatus) {
    console.log('⚠️ Dados insuficientes para sincronização');
    return false;
  }

  // Mapear status da Evolution para Supabase
  const statusMap = {
    'open': 'connected',
    'connecting': 'connecting', 
    'close': 'disconnected'
  };

  const targetStatus = statusMap[evolutionStatus.state] || 'disconnected';
  const targetPhoneConnected = evolutionStatus.state === 'open';

  // Verificar se precisa atualizar
  if (supabaseStatus.status === targetStatus && 
      supabaseStatus.phone_connected === targetPhoneConnected) {
    console.log('✅ Status já está sincronizado');
    return true;
  }

  console.log(`🔄 Sincronizando: ${evolutionStatus.state} -> ${targetStatus}`);

  // Usar service key para bypass RLS
  const updateData = {
    status: targetStatus,
    phone_connected: targetPhoneConnected,
    last_connected_at: targetPhoneConnected ? new Date().toISOString() : supabaseStatus.last_connected_at,
    updated_at: new Date().toISOString()
  };

  const result = await makeRequest(
    `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection?instance_id=eq.${TARGET_INSTANCE}`,
    {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${CONFIG.SUPABASE.serviceKey}`,
        'apikey': CONFIG.SUPABASE.serviceKey,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(updateData)
    }
  );

  if (result.success) {
    console.log('✅ Status sincronizado com sucesso');
    monitorState.totalSyncs++;
    monitorState.lastSync = new Date();
    return true;
  }

  console.log('❌ Erro na sincronização:', result.error || result.status);
  return false;
}

// Verificação de saúde do sistema
async function healthCheck() {
  console.log('\n🏥 === VERIFICAÇÃO DE SAÚDE ===');
  
  monitorState.totalChecks++;
  monitorState.lastCheck = new Date();
  
  try {
    // 1. Verificar Evolution API
    const evolutionStatus = await getEvolutionStatus();
    
    // 2. Verificar Supabase
    const supabaseStatus = await getSupabaseStatus();
    
    // 3. Sincronizar se necessário
    if (evolutionStatus && supabaseStatus) {
      const syncSuccess = await syncStatus(evolutionStatus, supabaseStatus);
      
      if (syncSuccess) {
        monitorState.consecutiveErrors = 0;
        console.log('✅ Sistema saudável e sincronizado');
        return true;
      }
    }
    
    monitorState.consecutiveErrors++;
    console.log(`⚠️ Problemas detectados (${monitorState.consecutiveErrors}/${CONFIG.MONITORING.maxRetries})`);
    
    // Notificar se muitos erros consecutivos
    if (monitorState.consecutiveErrors >= CONFIG.MONITORING.maxRetries) {
      await notifyError('Muitos erros consecutivos no monitoramento');
    }
    
    return false;
    
  } catch (error) {
    monitorState.consecutiveErrors++;
    console.log('❌ Erro na verificação de saúde:', error.message);
    await notifyError(`Erro no health check: ${error.message}`);
    return false;
  }
}

// Notificação de erro (webhook opcional)
async function notifyError(message) {
  if (!CONFIG.MONITORING.notificationWebhook) return;
  
  try {
    await makeRequest(CONFIG.MONITORING.notificationWebhook, {
      method: 'POST',
      body: JSON.stringify({
        type: 'error',
        message,
        instance: TARGET_INSTANCE,
        timestamp: new Date().toISOString(),
        consecutiveErrors: monitorState.consecutiveErrors
      })
    });
  } catch (error) {
    console.log('⚠️ Erro ao enviar notificação:', error.message);
  }
}

// Exibir estatísticas do monitor
function showStats() {
  const uptime = Math.floor((new Date() - monitorState.startTime) / 1000 / 60); // minutos
  
  console.log('\n📊 === ESTATÍSTICAS DO MONITOR ===');
  console.log(`⏱️ Tempo ativo: ${uptime} minutos`);
  console.log(`🔍 Total de verificações: ${monitorState.totalChecks}`);
  console.log(`🔄 Total de sincronizações: ${monitorState.totalSyncs}`);
  console.log(`❌ Erros consecutivos: ${monitorState.consecutiveErrors}`);
  console.log(`📅 Última verificação: ${monitorState.lastCheck?.toLocaleString() || 'Nunca'}`);
  console.log(`🔄 Última sincronização: ${monitorState.lastSync?.toLocaleString() || 'Nunca'}`);
}

// Loop principal do monitor
async function startMonitoring() {
  if (monitorState.isRunning) {
    console.log('⚠️ Monitor já está em execução');
    return;
  }
  
  monitorState.isRunning = true;
  console.log('🚀 === MONITOR AUTOMÁTICO INICIADO ===');
  console.log(`🎯 Instância: ${TARGET_INSTANCE}`);
  console.log(`⏰ Intervalo de verificação: ${CONFIG.MONITORING.checkInterval} minutos`);
  console.log(`🔄 Intervalo de sincronização: ${CONFIG.MONITORING.forceSyncInterval} horas`);
  console.log(`📅 Iniciado em: ${monitorState.startTime.toLocaleString()}\n`);
  
  // Verificação inicial
  await healthCheck();
  
  // Loop de monitoramento
  const checkIntervalMs = CONFIG.MONITORING.checkInterval * 60 * 1000;
  
  const monitorInterval = setInterval(async () => {
    if (!monitorState.isRunning) {
      clearInterval(monitorInterval);
      return;
    }
    
    await healthCheck();
    
    // Mostrar estatísticas a cada 10 verificações
    if (monitorState.totalChecks % 10 === 0) {
      showStats();
    }
    
  }, checkIntervalMs);
  
  // Sincronização forçada periódica
  const forceSyncMs = CONFIG.MONITORING.forceSyncInterval * 60 * 60 * 1000;
  
  const forceSyncInterval = setInterval(async () => {
    if (!monitorState.isRunning) {
      clearInterval(forceSyncInterval);
      return;
    }
    
    console.log('\n🔄 === SINCRONIZAÇÃO FORÇADA PERIÓDICA ===');
    await healthCheck();
    
  }, forceSyncMs);
  
  // Handlers para parada graceful
  process.on('SIGINT', () => {
    console.log('\n🛑 Parando monitor...');
    monitorState.isRunning = false;
    clearInterval(monitorInterval);
    clearInterval(forceSyncInterval);
    showStats();
    console.log('✅ Monitor parado com sucesso');
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    console.log('\n🛑 Parando monitor (SIGTERM)...');
    monitorState.isRunning = false;
    clearInterval(monitorInterval);
    clearInterval(forceSyncInterval);
    process.exit(0);
  });
}

// Função para parar o monitor
function stopMonitoring() {
  monitorState.isRunning = false;
  console.log('🛑 Monitor será parado na próxima verificação');
}

// Verificação única (sem loop)
async function runOnce() {
  console.log('🔍 === VERIFICAÇÃO ÚNICA ===');
  const success = await healthCheck();
  showStats();
  return success;
}

// Função principal
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--once') || args.includes('-o')) {
    // Execução única
    const success = await runOnce();
    process.exit(success ? 0 : 1);
  } else if (args.includes('--help') || args.includes('-h')) {
    // Ajuda
    console.log('\n📖 === MONITOR AUTOMÁTICO - AJUDA ===');
    console.log('Uso: node auto-sync-monitor.cjs [opções]');
    console.log('\nOpções:');
    console.log('  --once, -o     Executar verificação única');
    console.log('  --help, -h     Mostrar esta ajuda');
    console.log('  (sem opções)   Iniciar monitoramento contínuo');
    console.log('\nControles durante execução:');
    console.log('  Ctrl+C         Parar monitor gracefully');
    console.log('\nConfiguração:');
    console.log(`  Verificação: a cada ${CONFIG.MONITORING.checkInterval} minutos`);
    console.log(`  Sincronização: a cada ${CONFIG.MONITORING.forceSyncInterval} horas`);
    console.log(`  Max tentativas: ${CONFIG.MONITORING.maxRetries}`);
    process.exit(0);
  } else {
    // Monitoramento contínuo
    await startMonitoring();
  }
}

// Verificar se service key está disponível
if (!CONFIG.SUPABASE.serviceKey) {
  console.log('❌ SUPABASE_SERVICE_ROLE_KEY não encontrada no ambiente');
  console.log('💡 Execute: export SUPABASE_SERVICE_ROLE_KEY="sua_service_key"');
  process.exit(1);
}

// Executar
main().catch(error => {
  console.error('💥 Erro fatal no monitor:', error);
  process.exit(1);
});

// Exportar funções para uso externo
module.exports = {
  startMonitoring,
  stopMonitoring,
  runOnce,
  healthCheck,
  getEvolutionStatus,
  getSupabaseStatus,
  syncStatus,
  monitorState
};