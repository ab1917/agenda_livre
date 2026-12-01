const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixWhatsAppCounting() {
  try {
    console.log('🔧 Corrigindo contagem de mensagens WhatsApp...');
    console.log('=' .repeat(60));
    
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    
    // 1. Verificar dados atuais
    console.log('\n📊 1. Estado atual:');
    
    // Buscar plan limits
    const { data: planLimits, error: planError } = await supabase
      .rpc('get_user_plan_limits', { user_id: '612985af-b040-4c72-8d78-ccbe038973b1' });
    
    if (planError) {
      console.error('❌ Erro ao buscar plan limits:', planError);
    } else {
      console.log(`✅ WhatsApp messages used (plan_limits): ${planLimits.whatsapp_messages_used}`);
      console.log(`✅ WhatsApp messages limit: ${planLimits.whatsapp_messages_limit}`);
    }
    
    // Buscar automation_logs
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', professionalId)
      .order('created_at', { ascending: false });
    
    if (logsError) {
      console.error('❌ Erro ao buscar logs:', logsError);
    } else {
      console.log(`✅ Total de registros em automation_logs: ${logs.length}`);
      
      // Contar por status
      const successCount = logs.filter(log => log.status === 'success').length;
      const failedCount = logs.filter(log => log.status === 'failed').length;
      
      console.log(`   - Sucessos: ${successCount}`);
      console.log(`   - Falhas: ${failedCount}`);
    }
    
    // 2. Analisar período atual
    console.log('\n📅 2. Análise do período atual:');
    const periodStart = '2025-07-18T17:50:26.509152+00:00';
    const periodEnd = '2025-08-18T17:50:26.509152+00:00';
    
    const { data: periodLogs, error: periodError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', professionalId)
      .gte('created_at', periodStart)
      .lte('created_at', periodEnd);
    
    if (periodError) {
      console.error('❌ Erro ao buscar logs do período:', periodError);
    } else {
      console.log(`✅ Registros no período atual: ${periodLogs.length}`);
      
      const periodSuccess = periodLogs.filter(log => log.status === 'success').length;
      const periodFailed = periodLogs.filter(log => log.status === 'failed').length;
      
      console.log(`   - Sucessos no período: ${periodSuccess}`);
      console.log(`   - Falhas no período: ${periodFailed}`);
    }
    
    // 3. Propor soluções
    console.log('\n💡 3. SOLUÇÕES PROPOSTAS:');
    
    console.log('\n🎯 SOLUÇÃO RECOMENDADA:');
    console.log('   1. Remover dados hardcoded do DashboardNew.tsx');
    console.log('   2. Usar apenas planLimits.whatsapp_messages_used para exibir contagem');
    console.log('   3. Sincronizar plan_limits com automation_logs reais');
    
    console.log('\n📱 Dados hardcoded encontrados no DashboardNew.tsx:');
    console.log('   - 4 mensagens fictícias que não existem na automation_logs');
    console.log('   - Essas mensagens estão causando a discrepância');
    
    console.log('\n🔄 Para sincronizar:');
    console.log('   - Contar apenas mensagens com status "success" em automation_logs');
    console.log('   - Atualizar whatsapp_messages_used na plan_limits');
    console.log('   - Remover userProvidedWhatsAppData do DashboardNew.tsx');
    
    // 4. Calcular contagem correta
    console.log('\n📊 4. Contagem correta baseada em dados reais:');
    
    if (logs && logs.length > 0) {
      const realSuccessCount = logs.filter(log => log.status === 'success').length;
      const realPeriodSuccessCount = periodLogs ? periodLogs.filter(log => log.status === 'success').length : 0;
      
      console.log(`   - Total de mensagens enviadas com sucesso: ${realSuccessCount}`);
      console.log(`   - Mensagens enviadas no período atual: ${realPeriodSuccessCount}`);
      
      console.log('\n🎯 AÇÃO NECESSÁRIA:');
      console.log(`   - Atualizar whatsapp_messages_used para: ${realPeriodSuccessCount}`);
      console.log('   - Remover dados hardcoded do frontend');
      
      // Propor atualização da plan_limits
      if (realPeriodSuccessCount !== planLimits?.whatsapp_messages_used) {
        console.log('\n🔧 CORREÇÃO NECESSÁRIA:');
        console.log(`   - Plan limits mostra: ${planLimits?.whatsapp_messages_used}`);
        console.log(`   - Deveria mostrar: ${realPeriodSuccessCount}`);
        console.log(`   - Diferença: ${Math.abs((planLimits?.whatsapp_messages_used || 0) - realPeriodSuccessCount)}`);
      }
    }
    
    console.log('\n✅ PRÓXIMOS PASSOS:');
    console.log('   1. Editar DashboardNew.tsx para remover userProvidedWhatsAppData');
    console.log('   2. Usar apenas planLimits.whatsapp_messages_used');
    console.log('   3. Verificar se plan_limits está sendo atualizada corretamente');
    console.log('   4. Testar a contagem após as correções');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixWhatsAppCounting();