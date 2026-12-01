const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  console.log('VITE_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.log('SUPABASE_SERVICE_ROLE_KEY:', supabaseKey ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function investigateCountingDiscrepancy() {
  try {
    console.log('🔍 Investigando discrepâncias nas contagens...');
    console.log('=' .repeat(60));
    
    const testUserId = '612985af-b040-4c72-8d78-ccbe038973b1';
    
    // 1. Verificar dados da função get_user_plan_limits
    console.log('\n📊 1. Dados da função get_user_plan_limits:');
    const { data: planLimits, error: planError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: testUserId });
    
    if (planError) {
      console.error('❌ Erro:', planError);
    } else {
      console.log('✅ Resultado:');
      console.log(`   - Agendamentos usados: ${planLimits.appointments_used}`);
      console.log(`   - Mensagens WhatsApp usadas: ${planLimits.whatsapp_messages_used}`);
      console.log(`   - Período atual: ${planLimits.current_period_start} até ${planLimits.current_period_end}`);
    }
    
    // 2. Buscar professional_id
    console.log('\n🔍 2. Buscando professional_id:');
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('id')
      .eq('user_id', testUserId)
      .single();
    
    if (profError) {
      console.error('❌ Erro ao buscar professional:', profError);
      return;
    }
    
    const professionalId = professional.id;
    console.log(`✅ Professional ID: ${professionalId}`);
    
    // 3. Contar agendamentos reais no período atual
    console.log('\n📅 3. Contando agendamentos no período atual:');
    
    if (planLimits) {
      const periodStart = planLimits.current_period_start;
      const periodEnd = planLimits.current_period_end;
      
      const { count: realAppointmentCount, error: aptError } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('professional_id', professionalId)
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd);
      
      if (aptError) {
        console.error('❌ Erro ao contar agendamentos:', aptError);
      } else {
        console.log(`✅ Agendamentos reais no período: ${realAppointmentCount}`);
        console.log(`📊 Diferença: ${planLimits.appointments_used} (plan_limits) vs ${realAppointmentCount} (real)`);
        
        if (planLimits.appointments_used !== realAppointmentCount) {
          console.log('⚠️  DISCREPÂNCIA ENCONTRADA nos agendamentos!');
        }
      }
    }
    
    // 4. Contar mensagens WhatsApp reais
    console.log('\n📱 4. Contando mensagens WhatsApp:');
    
    // Contar na tabela automation_logs
    const { count: automationLogsCount, error: logsError } = await supabase
      .from('automation_logs')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', professionalId);
    
    if (logsError) {
      console.error('❌ Erro ao contar automation_logs:', logsError);
    } else {
      console.log(`✅ Total de registros em automation_logs: ${automationLogsCount}`);
    }
    
    // Contar mensagens WhatsApp no período atual
    if (planLimits) {
      const periodStart = planLimits.current_period_start;
      const periodEnd = planLimits.current_period_end;
      
      const { count: whatsappMessagesInPeriod, error: whatsappError } = await supabase
        .from('automation_logs')
        .select('*', { count: 'exact', head: true })
        .eq('professional_id', professionalId)
        .eq('event_type', 'whatsapp_message')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd);
      
      if (whatsappError) {
        console.error('❌ Erro ao contar mensagens WhatsApp:', whatsappError);
      } else {
        console.log(`✅ Mensagens WhatsApp no período: ${whatsappMessagesInPeriod}`);
        console.log(`📊 Diferença: ${planLimits.whatsapp_messages_used} (plan_limits) vs ${whatsappMessagesInPeriod} (real)`);
        
        if (planLimits.whatsapp_messages_used !== whatsappMessagesInPeriod) {
          console.log('⚠️  DISCREPÂNCIA ENCONTRADA nas mensagens WhatsApp!');
        }
      }
    }
    
    // 5. Verificar dados hardcoded no DashboardNew
    console.log('\n🔧 5. Analisando dados hardcoded no DashboardNew:');
    console.log('O DashboardNew.tsx contém 4 mensagens WhatsApp hardcoded no array userProvidedWhatsAppData.');
    console.log('Isso explica por que o card WhatsApp mostra 4 mensagens.');
    console.log('Essas mensagens não estão sendo contabilizadas na tabela automation_logs.');
    
    // 6. Verificar estrutura da tabela plan_limits
    console.log('\n🗃️  6. Verificando tabela plan_limits:');
    const { data: planLimitsTable, error: planLimitsTableError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', testUserId);
    
    if (planLimitsTableError) {
      console.log('⚠️ Erro ao acessar plan_limits:', planLimitsTableError.message);
    } else {
      console.log(`✅ Registros encontrados na plan_limits: ${planLimitsTable.length}`);
      if (planLimitsTable.length > 0) {
        console.log('📊 Dados da plan_limits:');
        planLimitsTable.forEach((record, index) => {
          console.log(`   ${index + 1}. appointments_used: ${record.appointments_used}, whatsapp_messages_used: ${record.whatsapp_messages_used}`);
        });
      }
    }
    
    // 7. Propor soluções
    console.log('\n💡 7. SOLUÇÕES PROPOSTAS:');
    console.log('\n📱 Para as mensagens WhatsApp:');
    console.log('   - Remover dados hardcoded do DashboardNew.tsx');
    console.log('   - Usar apenas planLimits.whatsapp_messages_used');
    console.log('   - Ou inserir as mensagens hardcoded na tabela automation_logs');
    
    console.log('\n📅 Para os agendamentos:');
    console.log('   - Verificar se a função get_user_plan_limits está calculando corretamente');
    console.log('   - Sincronizar contadores da plan_limits com dados reais');
    
    console.log('\n🔄 Para sincronização:');
    console.log('   - Criar função para recalcular contadores baseado em dados reais');
    console.log('   - Implementar triggers para manter contadores atualizados');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

investigateCountingDiscrepancy();