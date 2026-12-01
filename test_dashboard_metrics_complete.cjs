const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar a chave de serviço para ter permissões administrativas
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Simular a lógica do DashboardMetricsService
async function testDashboardMetrics() {
  try {
    console.log('🔍 Testando DashboardMetricsService completo...');
    
    // Usar o usuário que tem dados reais
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1'; // SafertyBr79
    console.log('👤 Testando com user_id:', userId);
    
    // 1. Buscar professional_id (como faz o DashboardMetricsService)
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('id')
      .eq('user_id', userId)
      .single();
    
    if (profError || !professional) {
      console.error('❌ Professional não encontrado:', profError);
      return;
    }
    
    const professionalId = professional.id;
    console.log('🏢 Professional ID encontrado:', professionalId);
    
    // 2. Buscar plan_limits para obter informações do ciclo (mais recente)
    const { data: planLimitsArray, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);
    
    const planLimits = planLimitsArray?.[0];
    
    if (planError || !planLimits) {
      console.error('❌ Plan limits não encontrado:', planError);
      return;
    }
    
    console.log('📊 Plan Limits encontrado:');
    console.log(`   Plano: ${planLimits.plan_name}`);
    console.log(`   Limite WhatsApp: ${planLimits.whatsapp_messages_limit}`);
    console.log(`   WhatsApp usado: ${planLimits.whatsapp_messages_used}`);
    console.log(`   Período atual termina: ${planLimits.current_period_end}`);
    
    // 3. Calcular datas do ciclo
    const cycleStartDate = new Date(planLimits.current_period_start);
    const cycleEndDate = new Date(planLimits.current_period_end);
    
    console.log('📅 Período do ciclo:');
    console.log(`   Início: ${cycleStartDate.toISOString()}`);
    console.log(`   Fim: ${cycleEndDate.toISOString()}`);
    
    // 4. Buscar confirmações no período (como faz o DashboardMetricsService)
    const { data: confirmations, error: confirmError } = await supabase
      .from('automation_logs')
      .select('id, created_at, event_type')
      .eq('professional_id', professionalId)
      .eq('event_type', 'confirmation')
      .gte('created_at', cycleStartDate.toISOString())
      .lte('created_at', cycleEndDate.toISOString());
    
    if (confirmError) {
      console.error('❌ Erro ao buscar confirmações:', confirmError);
    } else {
      console.log(`✅ Confirmações encontradas no ciclo: ${confirmations?.length || 0}`);
      if (confirmations && confirmations.length > 0) {
        console.log('📝 Primeiras confirmações:');
        confirmations.slice(0, 3).forEach((conf, index) => {
          console.log(`   ${index + 1}. ${conf.created_at} - ${conf.event_type}`);
        });
      }
    }
    
    // 5. Buscar total de mensagens no período
    const { data: allMessages, error: totalError } = await supabase
      .from('automation_logs')
      .select('id, created_at, event_type')
      .eq('professional_id', professionalId)
      .in('event_type', ['whatsapp_message_sent', 'confirmation', 'reminder'])
      .gte('created_at', cycleStartDate.toISOString())
      .lte('created_at', cycleEndDate.toISOString());
    
    if (totalError) {
      console.error('❌ Erro ao buscar total de mensagens:', totalError);
    } else {
      console.log(`✅ Total de mensagens no ciclo: ${allMessages?.length || 0}`);
      
      // Contar por tipo
      const messagesByType = {};
      allMessages?.forEach(msg => {
        messagesByType[msg.event_type] = (messagesByType[msg.event_type] || 0) + 1;
      });
      
      console.log('📊 Mensagens por tipo:');
      Object.entries(messagesByType).forEach(([type, count]) => {
        console.log(`   ${type}: ${count}`);
      });
    }
    
    // 6. Calcular métricas finais (como faz o DashboardMetricsService)
    const confirmationsSent = confirmations?.length || 0;
    const totalMessages = allMessages?.length || 0;
    const limit = planLimits.whatsapp_messages_limit || 0;
    const remaining = Math.max(0, limit - totalMessages);
    const usagePercentage = limit > 0 ? Math.round((totalMessages / limit) * 100) : 0;
    
    console.log('\n📈 MÉTRICAS FINAIS:');
    console.log(`   Confirmações enviadas: ${confirmationsSent}`);
    console.log(`   Total de mensagens: ${totalMessages}`);
    console.log(`   Limite: ${limit}`);
    console.log(`   Restantes: ${remaining}`);
    console.log(`   Percentual de uso: ${usagePercentage}%`);
    
    // 7. Verificar discrepância com plan_limits
    const planLimitsUsed = planLimits.whatsapp_messages_used || 0;
    const discrepancy = Math.abs(totalMessages - planLimitsUsed);
    
    console.log('\n🔍 VERIFICAÇÃO DE CONSISTÊNCIA:');
    console.log(`   Calculado: ${totalMessages}`);
    console.log(`   Plan Limits: ${planLimitsUsed}`);
    console.log(`   Discrepância: ${discrepancy}`);
    
    if (discrepancy > 0) {
      console.log('⚠️ Há discrepância! Seria necessário sincronizar.');
    } else {
      console.log('✅ Dados consistentes!');
    }
    
    // 8. Testar também com período mais amplo (últimos 30 dias)
    console.log('\n🔍 TESTE COM ÚLTIMOS 30 DIAS:');
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    const { data: last30Days } = await supabase
      .from('automation_logs')
      .select('id, created_at, event_type')
      .eq('professional_id', professionalId)
      .in('event_type', ['whatsapp_message_sent', 'confirmation', 'reminder'])
      .gte('created_at', thirtyDaysAgo.toISOString());
    
    console.log(`   Mensagens nos últimos 30 dias: ${last30Days?.length || 0}`);
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testDashboardMetrics();