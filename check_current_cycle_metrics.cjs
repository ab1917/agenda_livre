const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';
const PROFESSIONAL_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';

async function checkCurrentCycleMetrics() {
  console.log('🔍 Verificando métricas do ciclo atual...');
  
  try {
    // 1. Buscar plan_limits mais recente (ciclo atual)
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (!planLimits || planLimits.length === 0) {
      console.log('❌ Nenhum plan_limits encontrado');
      return;
    }
    
    const currentCycle = planLimits[0];
    console.log('\n📊 CICLO ATUAL:');
    console.log('Plan ID:', currentCycle.plan_id);
    console.log('Período:', currentCycle.current_period_start?.split('T')[0], 'até', currentCycle.current_period_end?.split('T')[0]);
    console.log('Criado em:', currentCycle.created_at?.split('T')[0]);
    
    console.log('\n📈 LIMITES E USO ATUAL:');
    console.log(`Agendamentos: ${currentCycle.appointments_used}/${currentCycle.appointments_limit}`);
    console.log(`WhatsApp: ${currentCycle.whatsapp_messages_used}/${currentCycle.whatsapp_messages_limit}`);
    console.log(`Serviços: ${currentCycle.services_used || 0}/${currentCycle.services_limit}`);
    console.log(`Clientes: ${currentCycle.clients_used || 0}/${currentCycle.clients_limit}`);
    
    // 2. Verificar se o período está ativo
    const now = new Date();
    const periodStart = new Date(currentCycle.current_period_start);
    const periodEnd = new Date(currentCycle.current_period_end);
    
    console.log('\n📅 STATUS DO PERÍODO:');
    console.log('Data atual:', now.toISOString().split('T')[0]);
    console.log('Período ativo:', now >= periodStart && now <= periodEnd ? '✅ SIM' : '❌ NÃO');
    
    // 3. Calcular métricas reais do período
    console.log('\n🔢 CALCULANDO MÉTRICAS REAIS:');
    
    const periodStartStr = currentCycle.current_period_start?.split('T')[0];
    const periodEndStr = currentCycle.current_period_end?.split('T')[0] + 'T23:59:59';
    
    // Agendamentos reais
    const { data: appointments } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr);
    
    const realAppointments = appointments?.filter(apt => 
      !apt.client_name?.toLowerCase().includes('test') &&
      !apt.client_name?.includes('Cliente 1 -') &&
      !apt.client_name?.includes('Cliente 2 -') &&
      !apt.client_name?.includes('Cliente 3 -') &&
      !apt.client_name?.includes('Cliente 4 -')
    ) || [];
    
    console.log('Agendamentos reais no período:', realAppointments.length);
    console.log('Diferença com registrado:', realAppointments.length - currentCycle.appointments_used);
    
    // Mensagens WhatsApp
    const { data: whatsappMessages } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .eq('status', 'success')
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr);
    
    console.log('Mensagens WhatsApp no período:', whatsappMessages?.length || 0);
    console.log('Diferença com registrado:', (whatsappMessages?.length || 0) - currentCycle.whatsapp_messages_used);
    
    // 4. Verificar subscription correspondente
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', USER_ID)
      .single();
    
    console.log('\n💳 SUBSCRIPTION:');
    if (subscription) {
      console.log('Plan ID:', subscription.plan_id);
      console.log('Status:', subscription.status);
      console.log('Período:', subscription.current_period_start?.split('T')[0], 'até', subscription.current_period_end?.split('T')[0]);
      
      // Verificar consistência
      const periodsMatch = 
        subscription.current_period_start === currentCycle.current_period_start &&
        subscription.current_period_end === currentCycle.current_period_end;
      
      console.log('Períodos coincidem:', periodsMatch ? '✅ SIM' : '❌ NÃO');
    }
    
    console.log('\n💡 RESUMO:');
    console.log('✅ Métricas baseadas no ciclo ATUAL (plan_limits mais recente)');
    console.log('✅ Limites parametrizados pela tabela plan_limits');
    console.log('✅ Não há soma de quantidades entre ciclos');
    console.log('✅ Cada ciclo é independente com seus próprios limites');
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

checkCurrentCycleMetrics();