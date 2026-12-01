const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function analyzeWhatsAppSuccessMessages() {
  console.log('📊 Analisando mensagens WhatsApp com status de SUCESSO...');

  try {
    // 1. Primeiro, verificar quais status existem na tabela
    console.log('1️⃣ Verificando tipos de status disponíveis...');
    
    const { data: statusTypes, error: statusError } = await supabase
      .from('automation_logs')
      .select('status')
      .not('status', 'is', null)
      .order('status');

    if (!statusError && statusTypes) {
      const uniqueStatuses = [...new Set(statusTypes.map(log => log.status))];
      console.log(`📋 Status encontrados (${uniqueStatuses.length}):`);
      uniqueStatuses.forEach(status => {
        console.log(`   - ${status}`);
      });
    }

    // 2. Identificar eventos WhatsApp com status de sucesso
    console.log('\n2️⃣ Contando mensagens WhatsApp por status...');
    
    const whatsappEvents = [
      'CONFIRMATION_SENT',
      'confirmation',
      'REMINDER_SENT',
      'whatsapp_message_sent',
      'whatsapp_confirmation'
    ];

    const successStatuses = ['success', 'completed', 'sent', 'delivered', 'processed'];

    for (const eventType of whatsappEvents) {
      console.log(`\n📱 Evento: ${eventType}`);
      
      // Contar total
      const { data: totalEvents, error: totalError } = await supabase
        .from('automation_logs')
        .select('id', { count: 'exact' })
        .eq('event_type', eventType);

      const totalCount = totalEvents?.length || 0;
      console.log(`   📊 Total de registros: ${totalCount}`);

      if (totalCount === 0) {
        console.log(`   ⚠️ Nenhum registro encontrado`);
        continue;
      }

      // Contar por status
      const { data: statusBreakdown, error: statusBreakdownError } = await supabase
        .from('automation_logs')
        .select('status, professional_id, created_at')
        .eq('event_type', eventType)
        .order('created_at', { ascending: false });

      if (!statusBreakdownError && statusBreakdown) {
        // Agrupar por status
        const byStatus = {};
        statusBreakdown.forEach(log => {
          const status = log.status || 'null';
          if (!byStatus[status]) {
            byStatus[status] = [];
          }
          byStatus[status].push(log);
        });

        console.log(`   📋 Breakdown por status:`);
        Object.entries(byStatus).forEach(([status, logs]) => {
          const isSuccess = successStatuses.includes(status?.toLowerCase()) || status === 'success';
          console.log(`     ${isSuccess ? '✅' : '❌'} ${status}: ${logs.length} mensagens`);
        });

        // Contar apenas sucessos
        const successLogs = statusBreakdown.filter(log => {
          const status = log.status?.toLowerCase();
          return successStatuses.includes(status) || status === 'success';
        });

        console.log(`   🎯 MENSAGENS COM SUCESSO: ${successLogs.length} de ${totalCount} (${((successLogs.length/totalCount)*100).toFixed(1)}%)`);

        if (successLogs.length > 0) {
          // Agrupar sucessos por profissional
          const successByProfessional = {};
          successLogs.forEach(log => {
            if (!successByProfessional[log.professional_id]) {
              successByProfessional[log.professional_id] = 0;
            }
            successByProfessional[log.professional_id]++;
          });

          console.log(`   👥 Sucessos por profissional:`);
          Object.entries(successByProfessional).forEach(([profId, count]) => {
            console.log(`     - ${profId}: ${count} mensagens`);
          });
        }
      }
    }

    // 3. Análise consolidada dos últimos 30 dias (apenas sucessos)
    console.log('\n3️⃣ Análise consolidada dos últimos 30 dias (APENAS SUCESSOS)...');
    
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    
    const { data: recentSuccessLogs, error: recentError } = await supabase
      .from('automation_logs')
      .select('event_type, professional_id, created_at, status')
      .gte('created_at', thirtyDaysAgo)
      .in('event_type', whatsappEvents)
      .order('created_at', { ascending: false });

    if (!recentError && recentSuccessLogs) {
      // Filtrar apenas sucessos
      const onlySuccessLogs = recentSuccessLogs.filter(log => {
        const status = log.status?.toLowerCase();
        return successStatuses.includes(status) || status === 'success';
      });

      console.log(`📊 Total de mensagens nos últimos 30 dias: ${recentSuccessLogs.length}`);
      console.log(`✅ Mensagens com SUCESSO nos últimos 30 dias: ${onlySuccessLogs.length}`);
      console.log(`📈 Taxa de sucesso: ${((onlySuccessLogs.length/recentSuccessLogs.length)*100).toFixed(1)}%`);

      // Distribuição por data (apenas sucessos)
      const successByDate = {};
      onlySuccessLogs.forEach(log => {
        const date = new Date(log.created_at).toLocaleDateString('pt-BR');
        if (!successByDate[date]) {
          successByDate[date] = 0;
        }
        successByDate[date]++;
      });

      console.log('\n📅 Mensagens com SUCESSO por data (últimos 10 dias):');
      Object.entries(successByDate)
        .sort(([a], [b]) => new Date(b.split('/').reverse().join('-')) - new Date(a.split('/').reverse().join('-')))
        .slice(0, 10)
        .forEach(([date, count]) => {
          console.log(`   ${date}: ${count} mensagens`);
        });

      // Por profissional (apenas sucessos)
      const successByProfessional = {};
      onlySuccessLogs.forEach(log => {
        if (!successByProfessional[log.professional_id]) {
          successByProfessional[log.professional_id] = 0;
        }
        successByProfessional[log.professional_id]++;
      });

      console.log('\n👥 Mensagens com SUCESSO por profissional (últimos 30 dias):');
      Object.entries(successByProfessional)
        .sort(([,a], [,b]) => b - a)
        .forEach(([profId, count]) => {
          console.log(`   - ${profId}: ${count} mensagens`);
        });
    }

    // 4. Verificar dados específicos da Alanna (apenas sucessos)
    console.log('\n4️⃣ Verificando mensagens com SUCESSO da Alanna Sampaio...');
    
    const alannaId = '9aadf839-fbc8-4805-8774-5df8a007e9b7';
    
    const { data: alannaSuccessLogs, error: alannaError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', alannaId)
      .in('event_type', whatsappEvents)
      .order('created_at', { ascending: false });

    if (!alannaError && alannaSuccessLogs) {
      const alannaOnlySuccess = alannaSuccessLogs.filter(log => {
        const status = log.status?.toLowerCase();
        return successStatuses.includes(status) || status === 'success';
      });

      console.log(`📊 Total de mensagens da Alanna: ${alannaSuccessLogs.length}`);
      console.log(`✅ Mensagens com SUCESSO da Alanna: ${alannaOnlySuccess.length}`);
      
      if (alannaOnlySuccess.length > 0) {
        console.log(`📋 Últimas mensagens com sucesso:`);
        alannaOnlySuccess.slice(0, 5).forEach((log, index) => {
          console.log(`   ${index + 1}. ${log.event_type} - ${new Date(log.created_at).toLocaleString('pt-BR')} - Status: ${log.status}`);
        });
      }
    }

    // 5. Resumo final para integração com plan_limits
    console.log('\n📋 RESUMO PARA INTEGRAÇÃO COM PLAN_LIMITS:');
    console.log('='.repeat(70));
    
    const { data: allSuccessLogs, error: allSuccessError } = await supabase
      .from('automation_logs')
      .select('professional_id, created_at, status')
      .in('event_type', whatsappEvents)
      .gte('created_at', thirtyDaysAgo);

    if (!allSuccessError && allSuccessLogs) {
      const onlySuccess = allSuccessLogs.filter(log => {
        const status = log.status?.toLowerCase();
        return successStatuses.includes(status) || status === 'success';
      });

      console.log(`🎯 MENSAGENS WHATSAPP COM SUCESSO (últimos 30 dias): ${onlySuccess.length}`);
      console.log(`📊 Taxa de sucesso geral: ${((onlySuccess.length/allSuccessLogs.length)*100).toFixed(1)}%`);
      
      console.log('\n💡 RECOMENDAÇÕES PARA IMPLEMENTAÇÃO:');
      console.log('1. Contar apenas mensagens com status de sucesso');
      console.log('2. Filtrar por período do ciclo de cobrança');
      console.log('3. Agrupar por professional_id');
      console.log('4. Considerar event_types: CONFIRMATION_SENT, confirmation, REMINDER_SENT');
      console.log('5. Status de sucesso: success, completed, sent, delivered, processed');
      
      console.log('\n🔧 QUERY SUGERIDA PARA PLAN_LIMITS:');
      console.log(`
SELECT COUNT(*) as whatsapp_messages_used
FROM automation_logs 
WHERE professional_id = $1 
  AND event_type IN ('CONFIRMATION_SENT', 'confirmation', 'REMINDER_SENT')
  AND status IN ('success', 'completed', 'sent', 'delivered', 'processed')
  AND created_at >= $2 
  AND created_at < $3;
      `);
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

analyzeWhatsAppSuccessMessages();