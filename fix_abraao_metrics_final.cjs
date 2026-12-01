const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PROFESSIONAL_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';
const USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function fixAbraaoMetricsFinal() {
  console.log('🔧 Corrigindo métricas do Abraão Silva...');
  
  try {
    // 1. Definir período de cobrança (15 de cada mês)
    const currentDate = new Date();
    const billingDay = 15;
    
    let periodStart, periodEnd;
    
    if (currentDate.getDate() >= billingDay) {
      periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), billingDay);
      periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, billingDay - 1);
    } else {
      periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, billingDay);
      periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), billingDay - 1);
    }
    
    console.log('Período atual:', periodStart.toISOString().split('T')[0], 'até', periodEnd.toISOString().split('T')[0]);
    
    // 2. Calcular métricas reais
    const periodStartStr = periodStart.toISOString().split('T')[0];
    const periodEndStr = periodEnd.toISOString().split('T')[0] + 'T23:59:59';
    
    // Agendamentos reais (sem dados de teste)
    const { data: appointments } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr);
    
    const realAppointments = appointments?.filter(apt => 
      !apt.client_name?.includes('Cliente 1 - 1') &&
      !apt.client_name?.includes('Cliente 2 - 1') &&
      !apt.client_name?.includes('Cliente 3 - 1') &&
      !apt.client_name?.includes('Cliente 4 - 1') &&
      !apt.client_name?.toLowerCase().includes('test')
    ) || [];
    
    // Mensagens WhatsApp
    const { data: whatsappMessages } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .eq('status', 'success')
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr);
    
    console.log('Agendamentos reais:', realAppointments.length);
    console.log('Mensagens WhatsApp:', whatsappMessages?.length || 0);
    
    // 3. Atualizar subscription
    await supabase
      .from('subscriptions')
      .update({
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', USER_ID);
    
    console.log('✅ Subscription atualizada');
    
    // 4. Limpar plan_limits antigos
    await supabase
      .from('plan_limits')
      .delete()
      .eq('user_id', USER_ID);
    
    console.log('✅ Plan limits antigos removidos');
    
    // 5. Criar novo plan_limits
    await supabase
      .from('plan_limits')
      .insert({
        user_id: USER_ID,
        plan_id: '4db720f7-11e5-4187-9553-18c27dec3c9a',
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        appointments_used: realAppointments.length,
        appointments_limit: 500,
        whatsapp_messages_used: whatsappMessages?.length || 0,
        whatsapp_messages_limit: 1000,
        services_limit: 50,
        clients_limit: 1000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    
    console.log('✅ Novo plan_limits criado');
    
    // 6. Verificação final
    const { data: finalSub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', USER_ID)
      .single();
    
    const { data: finalPlan } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', USER_ID)
      .single();
    
    console.log('\n--- RESULTADO FINAL ---');
    console.log('Subscription período:', finalSub.current_period_start.split('T')[0], 'até', finalSub.current_period_end.split('T')[0]);
    console.log('Plan limits período:', finalPlan.current_period_start.split('T')[0], 'até', finalPlan.current_period_end.split('T')[0]);
    console.log('Agendamentos:', finalPlan.appointments_used + '/' + finalPlan.appointments_limit);
    console.log('WhatsApp:', finalPlan.whatsapp_messages_used + '/' + finalPlan.whatsapp_messages_limit);
    
    console.log('\n🎉 Métricas corrigidas com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

fixAbraaoMetricsFinal();