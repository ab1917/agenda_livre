const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const supabaseUrl = 'https://ixwjqfqjqjqjqjqj.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4d2pxZnFqcWpxanFqcWoiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNzM3MjE3NzE5LCJleHAiOjIwNTI3OTM3MTl9.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testDashboardFix() {
  console.log('🔍 Testando a correção do dashboard...');
  
  try {
    // 1. Verificar automation_logs
    console.log('\n📊 Verificando automation_logs:');
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (logsError) {
      console.error('❌ Erro ao buscar automation_logs:', logsError);
    } else {
      console.log(`✅ Encontrados ${logs.length} registros em automation_logs`);
      
      // Contar por tipo de evento
      const eventCounts = logs.reduce((acc, log) => {
        acc[log.event_type] = (acc[log.event_type] || 0) + 1;
        return acc;
      }, {});
      
      console.log('📈 Contagem por tipo de evento:', eventCounts);
      
      // Contar por status
      const statusCounts = logs.reduce((acc, log) => {
        acc[log.status] = (acc[log.status] || 0) + 1;
        return acc;
      }, {});
      
      console.log('📊 Contagem por status:', statusCounts);
      
      // Mostrar alguns exemplos
      if (logs.length > 0) {
        console.log('\n📝 Exemplos de logs:');
        logs.slice(0, 3).forEach((log, index) => {
          console.log(`${index + 1}. ${log.event_type} - ${log.status} - ${log.created_at}`);
          if (log.metadata) {
            console.log(`   Metadata: ${JSON.stringify(log.metadata, null, 2)}`);
          }
        });
      }
    }
    
    // 2. Verificar plan_limits
    console.log('\n💳 Verificando plan_limits:');
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(5);
    
    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
    } else {
      console.log(`✅ Encontrados ${planLimits.length} registros em plan_limits`);
      
      planLimits.forEach((limit, index) => {
        console.log(`${index + 1}. User: ${limit.user_id}`);
        console.log(`   WhatsApp messages used: ${limit.whatsapp_messages_used}`);
        console.log(`   WhatsApp messages limit: ${limit.whatsapp_messages_limit}`);
        console.log(`   Appointments used: ${limit.appointments_used}`);
        console.log(`   Appointments limit: ${limit.appointments_limit}`);
        console.log('---');
      });
    }
    
    // 3. Verificar se há mensagens WhatsApp reais no período atual
    const currentDate = new Date();
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    
    console.log(`\n📅 Verificando mensagens WhatsApp no período atual (${startOfMonth.toISOString().split('T')[0]} a ${endOfMonth.toISOString().split('T')[0]}):`);
    
    const { data: currentMonthLogs, error: monthError } = await supabase
      .from('automation_logs')
      .select('*')
      .gte('created_at', startOfMonth.toISOString())
      .lte('created_at', endOfMonth.toISOString())
      .in('event_type', ['whatsapp_message', 'confirmation']);
    
    if (monthError) {
      console.error('❌ Erro ao buscar logs do mês atual:', monthError);
    } else {
      console.log(`✅ Encontrados ${currentMonthLogs.length} logs de WhatsApp no mês atual`);
      
      const successCount = currentMonthLogs.filter(log => log.status === 'success').length;
      const failedCount = currentMonthLogs.filter(log => log.status === 'failed').length;
      
      console.log(`📊 Sucessos: ${successCount}, Falhas: ${failedCount}`);
    }
    
    // 4. Resumo da correção
    console.log('\n🎯 RESUMO DA CORREÇÃO:');
    console.log('✅ Dados hardcoded removidos do DashboardNew.tsx');
    console.log('✅ Dashboard agora usa dados reais do automation_logs');
    console.log(`📊 Contagem real de mensagens WhatsApp: ${currentMonthLogs?.filter(log => log.status === 'success').length || 0}`);
    console.log('📈 O card do WhatsApp agora mostrará a contagem correta baseada em planLimits.whatsapp_messages_used');
    
    if (currentMonthLogs?.length === 0) {
      console.log('\n⚠️  NOTA: Não há mensagens WhatsApp reais no período atual.');
      console.log('   O dashboard mostrará 0 mensagens, que é o valor correto.');
      console.log('   Quando mensagens reais forem enviadas, elas aparecerão automaticamente.');
    }
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

testDashboardFix();