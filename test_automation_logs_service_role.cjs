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

async function testAutomationLogs() {
  try {
    console.log('🔍 Verificando tabela automation_logs com chave de serviço...');
    
    // 1. Verificar registros existentes
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(5);
    
    if (logsError) {
      console.error('❌ Erro ao buscar logs:', logsError);
      return;
    }
    
    console.log(`📊 Encontrados ${logs?.length || 0} registros na tabela automation_logs`);
    
    if (logs && logs.length > 0) {
      console.log('📝 Exemplo de registro:');
      console.log(JSON.stringify(logs[0], null, 2));
    } else {
      console.log('📝 Nenhum registro encontrado. Vamos inserir alguns dados de teste...');
      
      // Primeiro, vamos buscar um professional_id real
      const { data: professionals, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .limit(1);
      
      if (profError || !professionals || professionals.length === 0) {
        console.error('❌ Não foi possível encontrar um professional_id válido:', profError);
        return;
      }
      
      const professionalId = professionals[0].id;
      console.log('👤 Usando professional_id:', professionalId);
      
      // Inserir dados de teste
      const testData = [
        {
          professional_id: professionalId,
          event_type: 'confirmation',
          status: 'success',
          metadata: {
            client_name: 'João Silva',
            client_phone: '+5511999999999',
            appointment_date: '2025-01-31',
            appointment_time: '14:30',
            service_name: 'Consulta Médica',
            confirmation_code: 'ABC123'
          }
        },
        {
          professional_id: professionalId,
          event_type: 'whatsapp_message_sent',
          status: 'success',
          metadata: {
            client_name: 'Maria Santos',
            client_phone: '+5511888888888',
            appointment_date: '2025-02-01',
            appointment_time: '15:00',
            service_name: 'Consulta Odontológica',
            confirmation_code: 'DEF456'
          }
        },
        {
          professional_id: professionalId,
          event_type: 'reminder',
          status: 'success',
          metadata: {
            client_name: 'Pedro Costa',
            client_phone: '+5511777777777',
            appointment_date: '2025-02-02',
            appointment_time: '16:00',
            service_name: 'Fisioterapia',
            reminder_type: '24h'
          }
        },
        {
          professional_id: professionalId,
          event_type: 'confirmation',
          status: 'error',
          error_message: 'Falha na conexão com WhatsApp',
          metadata: {
            client_name: 'Ana Silva',
            client_phone: '+5511666666666',
            appointment_date: '2025-02-03',
            appointment_time: '17:00',
            service_name: 'Consulta Psicológica'
          }
        },
        {
          professional_id: professionalId,
          event_type: 'whatsapp_message_sent',
          status: 'success',
          metadata: {
            client_name: 'Carlos Oliveira',
            client_phone: '+5511555555555',
            appointment_date: '2025-02-04',
            appointment_time: '18:00',
            service_name: 'Consulta Dermatológica',
            confirmation_code: 'GHI789'
          }
        }
      ];
      
      console.log('📝 Inserindo dados de teste...');
      const { data: insertedData, error: insertError } = await supabase
        .from('automation_logs')
        .insert(testData)
        .select();
      
      if (insertError) {
        console.error('❌ Erro ao inserir dados de teste:', insertError);
        return;
      }
      
      console.log('✅ Dados de teste inseridos com sucesso!');
      console.log(`📊 ${insertedData?.length || 0} registros inseridos`);
      
      if (insertedData && insertedData.length > 0) {
        console.log('📝 Primeiro registro inserido:');
        console.log(JSON.stringify(insertedData[0], null, 2));
      }
    }
    
    // 2. Verificar contagem por event_type
    console.log('\n📈 Contagem por event_type:');
    const { data: confirmations } = await supabase
      .from('automation_logs')
      .select('id', { count: 'exact' })
      .eq('event_type', 'confirmation');
    
    const { data: whatsappMessages } = await supabase
      .from('automation_logs')
      .select('id', { count: 'exact' })
      .eq('event_type', 'whatsapp_message_sent');
    
    const { data: reminders } = await supabase
      .from('automation_logs')
      .select('id', { count: 'exact' })
      .eq('event_type', 'reminder');
    
    console.log(`  - confirmation: ${confirmations?.length || 0}`);
    console.log(`  - whatsapp_message_sent: ${whatsappMessages?.length || 0}`);
    console.log(`  - reminder: ${reminders?.length || 0}`);
    
    // 3. Testar a query que o DashboardMetricsService usa
    console.log('\n🔍 Testando query do DashboardMetricsService...');
    const { data: professionals } = await supabase
      .from('professionals')
      .select('id')
      .limit(1);
    
    if (professionals && professionals.length > 0) {
      const professionalId = professionals[0].id;
      
      // Query para confirmationsSent
      const { data: confirmationsSent, error: confError } = await supabase
        .from('automation_logs')
        .select('id', { count: 'exact' })
        .eq('professional_id', professionalId)
        .eq('event_type', 'confirmation')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
      
      // Query para totalMessages
      const { data: totalMessages, error: totalError } = await supabase
        .from('automation_logs')
        .select('id', { count: 'exact' })
        .eq('professional_id', professionalId)
        .in('event_type', ['whatsapp_message_sent', 'confirmation', 'reminder'])
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
      
      console.log(`  - Confirmações enviadas (últimos 30 dias): ${confirmationsSent?.length || 0}`);
      console.log(`  - Total de mensagens (últimos 30 dias): ${totalMessages?.length || 0}`);
      
      if (confError) console.error('❌ Erro na query de confirmações:', confError);
      if (totalError) console.error('❌ Erro na query de total:', totalError);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testAutomationLogs();