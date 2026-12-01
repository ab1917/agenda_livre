const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkConnectionsBeforeCleanup() {
  console.log('🔍 Verificando conexões WhatsApp antes da limpeza...');

  const duplicatedProfessionals = [
    '7498c2be-af39-4e8b-b087-2a08a15cbb47', // 7 registros
    'bf7ff64f-efb7-47a0-be7d-0a73f0751620'  // 4 registros
  ];

  try {
    for (const professionalId of duplicatedProfessionals) {
      console.log(`\n🔍 Analisando ${professionalId}:`);

      // 1. Verificar conexões WhatsApp
      const { data: connections, error: connectionsError } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('professional_id', professionalId);

      if (connectionsError) {
        console.log(`   ❌ Erro ao buscar conexões: ${connectionsError.message}`);
        continue;
      }

      if (!connections || connections.length === 0) {
        console.log(`   📱 Conexões WhatsApp: Nenhuma`);
        console.log(`   ✅ SEGURO para limpeza automática`);
      } else {
        console.log(`   📱 Conexões WhatsApp encontradas (${connections.length}):`);
        
        let hasActiveConnection = false;
        connections.forEach((conn, index) => {
          const isActive = conn.status === 'connected' || conn.status === 'qr_code' || conn.qr_code;
          if (isActive) hasActiveConnection = true;
          
          console.log(`      ${index + 1}. Instance: ${conn.instance_name || 'N/A'}`);
          console.log(`         Status: ${conn.status}`);
          console.log(`         QR Code: ${conn.qr_code ? 'Presente' : 'Ausente'}`);
          console.log(`         Criado: ${conn.created_at}`);
          console.log(`         Ativo: ${isActive ? '🟢 SIM' : '🔴 NÃO'}`);
        });

        if (hasActiveConnection) {
          console.log(`   ⚠️ CUIDADO: HÁ CONEXÕES ATIVAS!`);
          console.log(`   🚫 REQUER ANÁLISE MANUAL`);
        } else {
          console.log(`   ✅ SEGURO para limpeza (sem conexões ativas)`);
        }
      }

      // 2. Verificar atividade recente (últimos 7 dias)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: recentActivity, error: activityError } = await supabase
        .from('automation_logs')
        .select('id, event_type, created_at')
        .eq('professional_id', professionalId)
        .gte('created_at', sevenDaysAgo)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!activityError && recentActivity && recentActivity.length > 0) {
        console.log(`   📊 Atividade recente (7 dias): ${recentActivity.length} eventos`);
        const eventTypes = [...new Set(recentActivity.map(log => log.event_type))];
        console.log(`   📋 Tipos de eventos: ${eventTypes.join(', ')}`);
      } else {
        console.log(`   📊 Sem atividade recente (7 dias)`);
      }

      // 3. Mostrar configs para decidir qual manter
      const { data: configs, error: configsError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .order('created_at', { ascending: true });

      if (!configsError && configs) {
        console.log(`   📋 Configurações (${configs.length}):`);
        configs.forEach((config, index) => {
          console.log(`      ${index + 1}. ID: ${config.id}`);
          console.log(`         Criado: ${config.created_at}`);
          console.log(`         Confirmação: ${config.confirmation_enabled}`);
          console.log(`         Ativo: ${config.is_active}`);
          if (index === 0) {
            console.log(`         👑 MANTER (mais antigo)`);
          } else {
            console.log(`         🗑️ REMOVER`);
          }
        });
      }

      console.log(`   ${'='.repeat(60)}`);
    }

    // Resumo final
    console.log('\n📋 RESUMO E RECOMENDAÇÕES:');
    console.log('='.repeat(70));

    for (const professionalId of duplicatedProfessionals) {
      // Verificar conexões ativas
      const { data: activeConns } = await supabase
        .from('whatsapp_connection')
        .select('status, instance_name')
        .eq('professional_id', professionalId)
        .in('status', ['connected', 'qr_code']);

      const hasActiveConnections = activeConns && activeConns.length > 0;

      console.log(`\n👤 ${professionalId}:`);
      
      if (hasActiveConnections) {
        console.log(`   🟡 STATUS: CONEXÕES ATIVAS DETECTADAS`);
        console.log(`   ⚠️ AÇÃO: ANÁLISE MANUAL RECOMENDADA`);
        console.log(`   💡 Verificar qual config está sendo usado pela conexão ativa`);
      } else {
        console.log(`   🟢 STATUS: SEM CONEXÕES ATIVAS`);
        console.log(`   ✅ AÇÃO: LIMPEZA AUTOMÁTICA SEGURA`);
        console.log(`   📌 Manter o config mais antigo, remover os outros`);
      }
    }

    console.log('\n🎯 PRÓXIMOS PASSOS:');
    console.log('1. Para profissionais SEM conexões ativas: executar limpeza automática');
    console.log('2. Para profissionais COM conexões ativas: investigar manualmente');
    console.log('3. Após limpeza: adicionar constraint UNIQUE');
    console.log('4. Testar se erro 406 foi completamente resolvido');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkConnectionsBeforeCleanup();