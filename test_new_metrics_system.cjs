const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testNewMetricsSystem() {
  console.log('🔧 Testando novo sistema de métricas para todos os usuários...');
  
  try {
    // 1. Buscar todos os usuários com plan_limits
    const { data: allPlanLimits } = await supabase
      .from('plan_limits')
      .select('user_id')
      .order('created_at', { ascending: false });
    
    if (!allPlanLimits || allPlanLimits.length === 0) {
      console.log('❌ Nenhum plan_limits encontrado');
      return;
    }
    
    // Obter usuários únicos
    const uniqueUsers = [...new Set(allPlanLimits.map(pl => pl.user_id))];
    console.log(`\n📊 Encontrados ${uniqueUsers.length} usuários únicos com plan_limits`);
    
    // 2. Processar cada usuário
    for (let i = 0; i < uniqueUsers.length; i++) {
      const userId = uniqueUsers[i];
      console.log(`\n--- USUÁRIO ${i + 1}/${uniqueUsers.length} ---`);
      console.log('User ID:', userId);
      
      try {
        await processUserMetrics(userId);
      } catch (error) {
        console.error(`❌ Erro ao processar usuário ${userId}:`, error.message);
      }
    }
    
    console.log('\n🎉 Teste do sistema de métricas concluído!');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

async function processUserMetrics(userId) {
  // 1. Buscar plan_limits mais recente (ciclo atual)
  const { data: planLimits } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascendativo
    const now = new Date();
    const periodStart = new Date(currentPlanLimits.current_period_start);
    const periodEnd = new Date(currentPlanLimits.current_period_end);
    const isActivePeriod = now >= periodStart && now <= periodEnd;
    
    console.log('✅ Período ativo:', isActivePeriod ? 'SIM' : 'NÃO');
    
    // Mostrar métricas atuais
    console.log('\n📈 MÉTRICAS DO CICLO ATUAL:');
    console.log(`Agendamentos: ${currentPlanLimits.appointments_used}/${currentPlanLimits.appointments_limit} (${Math.round((currentPlanLimits.appointments_used/currentPlanLimits.appointments_limit)*100)}%)`);
    console.log(`WhatsApp: ${currentPlanLimits.whatsapp_messages_used}/${currentPlanLimits.whatsapp_messages_limit} (${Math.round((currentPlanLimits.whatsapp_messages_used/currentPlanLimits.whatsapp_messages_limit)*100)}%)`);
    console.log(`Serviços: ${currentPlanLimits.services_used || 0}/${currentPlanLimits.services_limit}`);
    console.log(`Clientes: ${currentPlanLimits.clients_used || 0}/${currentPlanLimits.clients_limit}`);
    
    // 2. Simular updateRealTimeMetrics
    console.log('\n🔄 SIMULANDO updateRealTimeMetrics():');
    
    const periodStartStr = currentPlanLimits.current_period_start.split('T')[0];
    const periodEndStr = currentPlanLimits.current_period_end.split('T')[0] + 'T23:59:59';
    
    // Calcular agendamentos reais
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
    
    console.log('Agendamentos reais calculados:', realAppointments.length);
    
    // Calcular mensagens WhatsApp
    const { data: whatsappMessages } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .eq('status', 'success')
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr);
    
    console.log('Mensagens WhatsApp calculadas:', whatsappMessages?.length || 0);
    
    // Calcular serviços
    const { data: services } = await supabase
      .from('services')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    console.log('Serviços ativos:', services?.length || 0);
    
    // Calcular clientes reais
    const { data: clients } = await supabase
      .from('clients')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    const realClients = clients?.filter(client => 
      !client.name?.toLowerCase().includes('test') &&
      client.name !== 'Cliente Teste'
    ) || [];
    
    console.log('Clientes reais:', realClients.length);
    
    // 3. Atualizar plan_limits com valores corretos
    console.log('\n💾 ATUALIZANDO PLAN_LIMITS:');
    
    const { error: updateError } = await supabase
      .from('plan_limits')
      .update({
        appointments_used: realAppointments.length,
        whatsapp_messages_used: whatsappMessages?.length || 0,
        services_used: services?.length || 0,
        clients_used: realClients.length,
        updated_at: new Date().toISOString()
      })
