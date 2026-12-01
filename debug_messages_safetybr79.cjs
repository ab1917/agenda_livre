const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function debugMessagesSafetybr79() {
  console.log('🔍 Investigando mensagens para usuário safetybr79...\n');
  
  try {
    // 1. Listar todos os profissionais para encontrar safetybr79
    console.log('1. Listando todos os profissionais:');
    const { data: allProfessionals, error: allError } = await supabase
      .from('professionals')
      .select('*');
    
    if (allError) {
      console.error('❌ Erro ao buscar profissionais:', allError);
      return;
    }
    
    console.log(`📋 Total de profissionais: ${allProfessionals?.length || 0}`);
    if (allProfessionals && allProfessionals.length > 0) {
      console.log('Profissionais encontrados:');
      allProfessionals.forEach((prof, index) => {
        console.log(`${index + 1}. ${prof.name} (${prof.id})`);
      });
    }
    
    // Buscar especificamente por safetybr79
    const userData = allProfessionals?.filter(prof => 
      prof.name && prof.name.toLowerCase().includes('safetybr79')
    );
    
    if (!userData || userData.length === 0) {
      console.log('❌ Usuário safetybr79 não encontrado');
      console.log('Tentando buscar por padrões similares...');
      
      const similarUsers = allProfessionals?.filter(prof => 
        prof.name && (prof.name.toLowerCase().includes('safety') || prof.name.toLowerCase().includes('br'))
      );
      
      if (similarUsers && similarUsers.length > 0) {
        console.log('Usuários similares encontrados:');
        similarUsers.forEach((prof, index) => {
          console.log(`${index + 1}. ${prof.name} (${prof.id})`);
        });
      }
      return;
    }
    
    const user = userData[0]; // Pegar o primeiro resultado
    console.log('✅ Usuário encontrado:', {
      id: user.id,
      name: user.name,
      email: user.email
    });
    
    // 2. Verificar plan_limits usando RPC
    console.log('\n2. Plan limits do usuário:');
    const { data: planLimits, error: planError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: user.id });
    
    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }
    
    if (!planLimits) {
      console.log('❌ Nenhum plan_limits encontrado para o usuário');
      return;
    }
    
    const currentPlan = planLimits;
    console.log('✅ Plan limits atual:', {
      id: currentPlan.id,
      cycle_start: currentPlan.cycle_start,
      cycle_end: currentPlan.cycle_end,
      whatsapp_messages_limit: currentPlan.whatsapp_messages_limit,
      whatsapp_messages_used: currentPlan.whatsapp_messages_used
    });
    
    // 3. Verificar automation_logs
    console.log('\n3. Mensagens na automation_logs:');
    const { data: automationLogs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', user.id)
      .eq('event_type', 'confirmation')
      .gte('created_at', currentPlan.cycle_start)
      .lte('created_at', currentPlan.cycle_end)
      .order('created_at', { ascending: false });
    
    if (logsError) {
      console.error('❌ Erro ao buscar automation_logs:', logsError);
      return;
    }
    
    console.log(`✅ Total de mensagens no período atual: ${automationLogs?.length || 0}`);
    
    if (automationLogs && automationLogs.length > 0) {
      console.log('\n📋 Últimas 5 mensagens:');
      automationLogs.slice(0, 5).forEach((log, index) => {
        console.log(`${index + 1}. ${log.created_at} - ${log.message || 'Sem mensagem'}`);
      });
    }
    
    // 4. Comparar com o valor em plan_limits
    const actualCount = automationLogs?.length || 0;
    const recordedCount = currentPlan.whatsapp_messages_used || 0;
    
    console.log('\n4. Comparação de contadores:');
    console.log(`📊 Mensagens reais (automation_logs): ${actualCount}`);
    console.log(`📊 Mensagens registradas (plan_limits): ${recordedCount}`);
    
    if (actualCount !== recordedCount) {
      console.log('⚠️  DISCREPÂNCIA ENCONTRADA!');
      console.log(`Diferença: ${actualCount - recordedCount}`);
      
      // 5. Atualizar o contador
      console.log('\n5. Atualizando contador...');
      const { data: updateResult, error: updateError } = await supabase
        .from('plan_limits')
        .update({ whatsapp_messages_used: actualCount })
        .eq('id', currentPlan.id)
        .select();
      
      if (updateError) {
        console.error('❌ Erro ao atualizar:', updateError);
      } else {
        console.log('✅ Contador atualizado com sucesso!');
        console.log('Novo valor:', updateResult[0]?.whatsapp_messages_used);
      }
    } else {
      console.log('✅ Contadores estão sincronizados');
    }
    
    // 6. Verificar se há mensagens fora do período atual
    console.log('\n6. Verificando mensagens fora do período atual:');
    const { data: allMessages, error: allError } = await supabase
      .from('automation_logs')
      .select('created_at')
      .eq('professional_id', user.id)
      .eq('event_type', 'confirmation')
      .order('created_at', { ascending: false });
    
    if (allError) {
      console.error('❌ Erro ao buscar todas as mensagens:', allError);
    } else {
      const outsideCurrentPeriod = allMessages?.filter(msg => 
        msg.created_at < currentPlan.cycle_start || msg.created_at > currentPlan.cycle_end
      ) || [];
      
      console.log(`📊 Total de mensagens (todos os períodos): ${allMessages?.length || 0}`);
      console.log(`📊 Mensagens fora do período atual: ${outsideCurrentPeriod.length}`);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugMessagesSafetybr79();