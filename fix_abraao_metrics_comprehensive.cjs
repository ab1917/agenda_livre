const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PROFESSIONAL_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';
const USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function fixAbraaoMetricsComprehensive() {
  console.log('🔧 Corrigindo métricas completas do Abraão Silva...');
  console.log('Professional ID:', PROFESSIONAL_ID);
  console.log('User ID:', USER_ID);
  
  try {
    // 1. Verificar dados atuais
    const { data: professionalData } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', PROFESSIONAL_ID)
      .single();
    
    console.log('\n👨‍💼 PROFISSIONAL:', professionalData.name);
    
    // 2. Definir período de cobrança (dia 15 de cada mês)
    const currentDate = new Date();
    const billingDay = 15;
    
    let periodStart, periodEnd, nextBillingDate;
    
    if (currentDate.getDate() >= billingDay) {
      // Período atual: 15 deste mês até 14 do próximo
      periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), billingDay);
      periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, billingDay - 1);
      nextBillingDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, billingDay);
    } else {
      // Período atual: 15 do mês passado até 14 deste mês
      periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, billingDay);
      periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), billingDay - 1);
      nextBillingDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), billingDay);
    }
    
    console.log('\n📅 PERÍODO DE COBRANÇA:');
    console.log('Início:', periodStart.toISOString().split('T')[0]);
    console.log('Fim:', periodEnd.toISOString().split('T')[0]);
    console.log('Próxima cobrança:', nextBillingDate.toISOString().split('T')[0]);
    
    // 3. Criar/atualizar subscription
    const { error: subError } = await supabase
      .from('subscriptions')
      .upsert({
        user_id: USER_ID,
        status: 'active',
        plan_id: 'pro',
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        billing_date: nextBillingDate.toISOString().split('T')[0],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });
    
    if (subError) {
      console.error('❌ Erro ao criar subscription:', subError);
    } else {
      console.log('✅ Subscription criada/atualizada');
    }    

    // 4. Calcular métricas do período atual
    console.log('\n📊 CALCULANDO MÉTRICAS DO PERÍODO:');
    
    const periodStartStr = periodStart.toISOString().split('T')[0];
    const periodEndStr = periodEnd.toISOString().split('T')[0] + 'T23:59:59';
    
    // Agendamentos reais do período
    const { data: appointments } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr);
    
    const realAppointments = appointments?.filter(apt => 
      !apt.client_name?.toLowerCase().includes('test') &&
      !apt.client_email?.toLowerCase().includes('test') &&
      apt.client_name !== 'Cliente Teste'
    ) || [];
    
    console.log('Agendamentos reais:', realAppointments.length);
    
    // Mensagens WhatsApp do período
    const { data: whatsappMessages } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .eq('status', 'success')
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr);
    
    console.log('Mensagens WhatsApp:', whatsappMessages?.length || 0);
    
    // Serviços ativos
    const { data: services } = await supabase
      .from('services')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    console.log('Serviços ativos:', services?.length || 0);
    
    // Clientes reais
    const { data: clients } = await supabase
      .from('clients')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    const realClients = clients?.filter(client => 
      !client.name?.toLowerCase().includes('test') &&
      !client.email?.toLowerCase().includes('test') &&
      client.name !== 'Cliente Teste'
    ) || [];
    
    console.log('Clientes reais:', realClients.length);
    
    // 5. Criar/atualizar plan_limits
    console.log('\n📋 ATUALIZANDO PLAN LIMITS:');
    
    const { error: planError } = await supabase
      .from('plan_limits')
      .upsert({
        user_id: USER_ID,
        billing_cycle_start: periodStart.toISOString(),
        billing_cycle_end: periodEnd.toISOString(),
        appointments_used: realAppointments.length,
        appointments_limit: 500,
        whatsapp_messages_used: whatsappMessages?.length || 0,
        whatsapp_messages_limit: 1000,
        services_used: services?.length || 0,
        services_limit: 50,
        clients_used: realClients.length,
        clients_limit: 1000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });
    
    if (planError) {
      console.error('❌ Erro ao atualizar plan_limits:', planError);
    } else {
      console.log('✅ Plan limits atualizado');
    }   
 
    // 6. Criar registro de pagamento se não existir
    console.log('\n💰 VERIFICANDO PAGAMENTO STRIPE:');
    
    const { data: existingPayment } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', USER_ID)
      .eq('billing_cycle_start', periodStart.toISOString())
      .single();
    
    if (!existingPayment) {
      const { error: paymentError } = await supabase
        .from('stripe_payments')
        .insert({
          user_id: USER_ID,
          status: 'paid',
          amount_total: 4900,
          billing_cycle_start: periodStart.toISOString(),
          billing_cycle_end: periodEnd.toISOString(),
          created_at: new Date().toISOString()
        });
      
      if (paymentError) {
        console.error('❌ Erro ao criar pagamento:', paymentError);
      } else {
        console.log('✅ Registro de pagamento criado');
      }
    } else {
      console.log('✅ Pagamento já existe para este período');
    }
    
    // 7. Verificação final
    console.log('\n🔍 VERIFICAÇÃO FINAL:');
    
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
    
    if (finalSub && finalPlan) {
      console.log('\n--- RESUMO FINAL ---');
      console.log('Status da assinatura:', finalSub.status);
      console.log('Plano:', finalSub.plan_id);
      console.log('Período:', finalSub.current_period_start.split('T')[0], 'até', finalSub.current_period_end.split('T')[0]);
      console.log('Próxima cobrança:', finalSub.billing_date);
      
      console.log('\n--- MÉTRICAS ATUAIS ---');
      console.log(`📅 Agendamentos: ${finalPlan.appointments_used}/${finalPlan.appointments_limit}`);
      console.log(`📱 WhatsApp: ${finalPlan.whatsapp_messages_used}/${finalPlan.whatsapp_messages_limit}`);
      console.log(`🛠️ Serviços: ${finalPlan.services_used}/${finalPlan.services_limit}`);
      console.log(`👥 Clientes: ${finalPlan.clients_used}/${finalPlan.clients_limit}`);
      
      // Verificar consistência
      const subPeriod = `${finalSub.current_period_start} - ${finalSub.current_period_end}`;
      const planPeriod = `${finalPlan.billing_cycle_start} - ${finalPlan.billing_cycle_end}`;
      
      if (subPeriod === planPeriod) {
        console.log('\n✅ SISTEMA CONSISTENTE - Todos os períodos estão sincronizados!');
      } else {
        console.log('\n⚠️ INCONSISTÊNCIA DETECTADA:');
        console.log('Subscription:', subPeriod);
        console.log('Plan Limits:', planPeriod);
      }
    }
    
    console.log('\n🎉 Correção completa finalizada!');
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

fixAbraaoMetricsComprehensive();