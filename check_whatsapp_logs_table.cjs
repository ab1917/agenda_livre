const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkWhatsAppLogsTable() {
  console.log('📊 Analisando mensagens WhatsApp na tabela automation_logs...');

  try {
    // 1. Verificar estrutura da tabela automation_logs
    console.log('1️⃣ Verificando estrutura da tabela automation_logs...');
    
    const { data: sampleLogs, error: sampleError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(5)
      .order('created_at', { ascending: false });

    if (sampleError) {
      console.log('❌ Erro ao acessar automation_logs:', sampleError.message);
      return;
    }

    if (!sampleLogs || sampleLogs.length === 0) {
      console.log('⚠️ Nenhum log encontrado na tabela automation_logs');
      return;
    }

    console.log('✅ Tabela automation_logs acessível');
    console.log('📋 Estrutura dos logs (amostra):');
    console.log('   Colunas disponíveis:', Object.keys(sampleLogs[0]));

    // 2. Identificar tipos de eventos relacionados ao WhatsApp
    console.log('\n2️⃣ Identificando tipos de eventos WhatsApp...');
    
    const { data: eventTypes, error: eventTypesError } = await supabase
      .from('automation_logs')
      .select('event_type')
      .not('event_type', 'is', null)
      .order('event_type');

    if (!eventTypesError && eventTypes) {
      const uniqueEventTypes = [...new Set(eventTypes.map(log => log.event_type))];
      console.log(`📊 Tipos de eventos encontrados (${uniqueEventTypes.length}):`);
      
      const whatsappEvents = uniqueEventTypes.filter(type => 
        type && (
          type.toLowerCase().includes('whatsapp') ||
          type.toLowerCase().includes('confirmation') ||
          type.toLowerCase().includes('reminder') ||
          type.toLowerCase().includes('message')
        )
      );

      uniqueEventTypes.forEach(type => {
        const isWhatsApp = whatsappEvents.includes(type);
        console.log(`   ${isWhatsApp ? '📱' : '📋'} ${type}`);
      });

      console.log(`\n📱 Eventos relacionados ao WhatsApp: ${whatsappEvents.length}`);
      whatsappEvents.forEach(type => {
        console.log(`   - ${type}`);
      });
    }

    // 3. Contar mensagens de confirmação por profissional
    console.log('\n3️⃣ Contando mensagens de confirmação por profissional...');
    
    const confirmationEvents = [
      'CONFIRMATION_SENT',
      'whatsapp_message_sent',
      'confirmation',
      'whatsapp_confirmation',
      'appointment_confirmation'
    ];

    for (const eventType of confirmationEvents) {
      const { data: eventCount, error: countError } = await supabase
        .from('automation_logs')
        .select('professional_id, created_at')
        .eq('event_type', eventType)
        .order('created_at', { ascending: false });

      if (!countError && eventCount && eventCount.length > 0) {
        console.log(`\n📱 Evento: ${eventType}`);
        console.log(`   Total de mensagens: ${eventCount.length}`);
        
        // Agrupar por profissional
        const byProfessional = {};
        eventCount.forEach(log => {
          if (!byProfessional[log.professional_id]) {
            byProfessional[log.professional_id] = 0;
          }
          byProfessional[log.professional_id]++;
        });

        console.log(`   Profissionais com mensagens: ${Object.keys(byProfessional).length}`);
        Object.entries(byProfessional).forEach(([profId, count]) => {
          console.log(`     - ${profId}: ${count} mensagens`);
        });

        // Mostrar últimas 3 mensagens
        console.log(`   Últimas 3 mensagens:`);
        eventCount.slice(0, 3).forEach((log, index) => {
          console.log(`     ${index + 1}. ${new Date(log.created_at).toLocaleString('pt-BR')} - ${log.professional_id}`);
        });
      } else {
        console.log(`📋 Evento: ${eventType} - Nenhuma mensagem encontrada`);
      }
    }

    // 4. Análise por período (últimos 30 dias)
    console.log('\n4️⃣ Análise dos últimos 30 dias...');
    
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    
    const { data: recentLogs, error: recentError } = await supabase
      .from('automation_logs')
      .select('event_type, professional_id, created_at')
      .gte('created_at', thirtyDaysAgo)
      .in('event_type', confirmationEvents)
      .order('created_at', { ascending: false });

    if (!recentError && recentLogs) {
      console.log(`📊 Mensagens WhatsApp nos últimos 30 dias: ${recentLogs.length}`);
      
      // Agrupar por data
      const byDate = {};
      recentLogs.forEach(log => {
        const date = new Date(log.created_at).toLocaleDateString('pt-BR');
        if (!byDate[date]) {
          byDate[date] = 0;
        }
        byDate[date]++;
      });

      console.log('📅 Distribuição por data (últimos 10 dias):');
      Object.entries(byDate)
        .sort(([a], [b]) => new Date(b.split('/').reverse().join('-')) - new Date(a.split('/').reverse().join('-')))
        .slice(0, 10)
        .forEach(([date, count]) => {
          console.log(`   ${date}: ${count} mensagens`);
        });
    }

    // 5. Verificar dados específicos da Alanna
    console.log('\n5️⃣ Verificando mensagens da Alanna Sampaio...');
    
    const alannaId = '9aadf839-fbc8-4805-8774-5df8a007e9b7';
    
    const { data: alannaLogs, error: alannaError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', alannaId)
      .in('event_type', confirmationEvents)
      .order('created_at', { ascending: false })
      .limit(10);

    if (!alannaError && alannaLogs) {
      console.log(`📱 Mensagens da Alanna: ${alannaLogs.length} (últimas 10)`);
      alannaLogs.forEach((log, index) => {
        console.log(`   ${index + 1}. ${log.event_type} - ${new Date(log.created_at).toLocaleString('pt-BR')}`);
        if (log.details) {
          console.log(`      Detalhes: ${JSON.stringify(log.details).substring(0, 100)}...`);
        }
      });
    } else {
      console.log('📋 Nenhuma mensagem encontrada para Alanna');
    }

    // 6. Análise por STATUS das mensagens
    console.log('\n6️⃣ Analisando mensagens por STATUS...');
    
    const { data: allStatusLogs, error: statusError } = await supabase
      .from('automation_logs')
      .select('event_type, status, created_at, professional_id, details')
      .in('event_type', confirmationEvents)
      .order('created_at', { ascending: false });

    if (!statusError && allStatusLogs) {
      console.log(`📊 Total de logs com status: ${allStatusLogs.length}`);
      
      // Agrupar por status
      const byStatus = {};
      allStatusLogs.forEach(log => {
        const status = log.status || 'sem_status';
        if (!byStatus[status]) {
          byStatus[status] = 0;
        }
        byStatus[status]++;
      });

      console.log('📋 Distribuição por STATUS:');
      Object.entries(byStatus)
        .sort(([,a], [,b]) => b - a)
        .forEach(([status, count]) => {
          const statusIcon = status === 'success' ? '✅' : 
                           status === 'error' ? '❌' : 
                           status === 'pending' ? '⏳' : 
                           status === 'sent' ? '📤' : 
                           status === 'delivered' ? '📨' : '📋';
          console.log(`   ${statusIcon} ${status}: ${count} mensagens`);
        });

      // Mostrar mensagens com erro
      const errorLogs = allStatusLogs.filter(log => log.status === 'error');
      if (errorLogs.length > 0) {
        console.log(`\n❌ Mensagens com ERRO (${errorLogs.length}):`);
        errorLogs.slice(0, 5).forEach((log, index) => {
          console.log(`   ${index + 1}. ${log.event_type} - ${new Date(log.created_at).toLocaleString('pt-BR')}`);
          if (log.details && log.details.error) {
            console.log(`      Erro: ${log.details.error}`);
          }
        });
      }

      // Mostrar mensagens enviadas com sucesso
      const successLogs = allStatusLogs.filter(log => log.status === 'success' || log.status === 'sent');
      console.log(`\n✅ Mensagens ENVIADAS com sucesso: ${successLogs.length}`);
      
      if (successLogs.length > 0) {
        // Últimas 5 mensagens enviadas
        console.log('📤 Últimas 5 mensagens enviadas:');
        successLogs.slice(0, 5).forEach((log, index) => {
          console.log(`   ${index + 1}. ${log.event_type} - ${new Date(log.created_at).toLocaleString('pt-BR')}`);
          console.log(`      Profissional: ${log.professional_id}`);
        });
      }
    }

    // 7. Verificar se há logs com detalhes sobre WhatsApp
    console.log('\n7️⃣ Verificando logs com detalhes sobre WhatsApp...');
    
    const { data: detailedLogs, error: detailedError } = await supabase
      .from('automation_logs')
      .select('event_type, details, created_at, professional_id, status')
      .not('details', 'is', null)
      .order('created_at', { ascending: false })
      .limit(20);

    if (!detailedError && detailedLogs) {
      const whatsappDetailedLogs = detailedLogs.filter(log => {
        const details = JSON.stringify(log.details || {}).toLowerCase();
        return details.includes('whatsapp') || details.includes('message') || details.includes('phone');
      });

      console.log(`📋 Logs com detalhes WhatsApp: ${whatsappDetailedLogs.length}`);
      whatsappDetailedLogs.slice(0, 5).forEach((log, index) => {
        console.log(`   ${index + 1}. ${log.event_type} - Status: ${log.status || 'N/A'} - ${new Date(log.created_at).toLocaleString('pt-BR')}`);
        console.log(`      Detalhes: ${JSON.stringify(log.details).substring(0, 150)}...`);
      });
    }

    // 7. Resumo final
    console.log('\n📋 RESUMO DA ANÁLISE:');
    console.log('='.repeat(60));
    
    const { data: totalWhatsAppLogs, error: totalError } = await supabase
      .from('automation_logs')
      .select('id', { count: 'exact' })
      .in('event_type', confirmationEvents);

    if (!totalError) {
      console.log(`📊 Total de mensagens WhatsApp registradas: ${totalWhatsAppLogs?.length || 0}`);
    }

    console.log('\n🎯 PRÓXIMOS PASSOS:');
    console.log('1. Implementar contagem de mensagens WhatsApp no dashboard');
    console.log('2. Criar métricas por período (diário, mensal)');
    console.log('3. Adicionar filtros por tipo de evento');
    console.log('4. Integrar com sistema de limites do plano');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkWhatsAppLogsTable();