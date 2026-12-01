const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const SAFERTYBR79_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

async function debugSafertyBr79Messages() {
  console.log('🔍 Investigando mensagens de WhatsApp para SafertyBr79...\n');
  
  try {
    // 1. Buscar plan_limits do usuário
    console.log('1. Buscando plan_limits do usuário...');
    const { data: planLimits, error: planError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: SAFERTYBR79_ID });
    
    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }
    
    if (!planLimits) {
      console.log('❌ Nenhum plan_limits encontrado para SafertyBr79');
      return;
    }
    
    console.log('✅ Plan limits encontrado:', {
      cycle_start: planLimits.cycle_start,
      cycle_end: planLimits.cycle_end,
      whatsapp_messages_limit: planLimits.whatsapp_messages_limit,
      whatsapp_messages_used: planLimits.whatsapp_messages_used
    });
    
    // 2. Buscar mensagens na automation_logs
    console.log('\n2. Buscando mensagens na automation_logs...');
    const { data: automationLogs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', SAFERTYBR79_ID)
      .eq('event_type', 'confirmation')
      .order('created_at', { ascending: false });
    
    if (logsError) {
      console.error('❌ Erro ao buscar automation_logs:', logsError);
      return;
    }
    
    console.log(`✅ Total de mensagens encontradas: ${automationLogs?.length || 0}`);
    
    if (automationLogs && automationLogs.length > 0) {
      console.log('\n📋 Últimas 10 mensagens:');
      automationLogs.slice(0, 10).forEach((log, index) => {
        console.log(`${index + 1}. ${log.created_at} - Status: ${log.status} - ${log.message?.substring(0, 50)}...`);
      });
      
      // 3. Filtrar mensagens no período atual
      const currentPeriodMessages = automationLogs.filter(log => 
        log.created_at >= planLimits.cycle_start && 
        log.created_at <= planLimits.cycle_end
      );
      
      console.log(`\n📊 Mensagens no período atual (${planLimits.cycle_start} a ${planLimits.cycle_end}):`);
      console.log(`   Total: ${currentPeriodMessages.length}`);
      
      // Contar por status
      const statusCounts = {};
      currentPeriodMessages.forEach(log => {
        statusCounts[log.status] = (statusCounts[log.status] || 0) + 1;
      });
      
      console.log('   Por status:');
      Object.entries(statusCounts).forEach(([status, count]) => {
        console.log(`     ${status}: ${count}`);
      });
      
      // 4. Comparar com plan_limits
      console.log('\n4. Comparação de contadores:');
      console.log(`📊 Mensagens reais (automation_logs): ${currentPeriodMessages.length}`);
      console.log(`📊 Mensagens registradas (plan_limits): ${planLimits.whatsapp_messages_used}`);
      
      if (currentPeriodMessages.length !== planLimits.whatsapp_messages_used) {
        console.log('⚠️  DISCREPÂNCIA ENCONTRADA!');
        console.log(`Diferença: ${currentPeriodMessages.length - planLimits.whatsapp_messages_used}`);
        
        // 5. Atualizar contador se necessário
        console.log('\n5. Atualizando contador...');
        
        // Primeiro, buscar o registro atual na tabela plan_limits
        const { data: currentPlanLimits, error: currentError } = await supabase
          .from('plan_limits')
          .select('*')
          .eq('user_id', SAFERTYBR79_ID)
          .order('created_at', { ascending: false })
          .limit(1);
        
        if (currentError) {
          console.error('❌ Erro ao buscar plan_limits atual:', currentError);
        } else if (currentPlanLimits && currentPlanLimits.length > 0) {
          const { data: updateResult, error: updateError } = await supabase
            .from('plan_limits')
            .update({ whatsapp_messages_used: currentPeriodMessages.length })
            .eq('id', currentPlanLimits[0].id)
            .select();
          
          if (updateError) {
            console.error('❌ Erro ao atualizar:', updateError);
          } else {
            console.log('✅ Contador atualizado com sucesso!');
            console.log(`Novo valor: ${updateResult[0]?.whatsapp_messages_used}`);
          }
        }
      } else {
        console.log('✅ Contadores estão sincronizados');
      }
      
      // 6. Mostrar mensagens recentes detalhadas
      if (currentPeriodMessages.length > 0) {
        console.log('\n6. Mensagens do período atual (detalhadas):');
        currentPeriodMessages.slice(0, 5).forEach((log, index) => {
          console.log(`\n${index + 1}. Mensagem:`, {
            id: log.id,
            created_at: log.created_at,
            status: log.status,
            event_type: log.event_type,
            message: log.message
          });
        });
      }
      
    } else {
      console.log('❌ Nenhuma mensagem encontrada para SafertyBr79');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugSafertyBr79Messages();