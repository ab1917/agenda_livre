const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkUserPlan() {
  try {
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    console.log('🔍 Verificando dados do usuário:', userId);
    
    // 1. Verificar plan_limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }
    
    console.log('\n📊 PLAN LIMITS (ordenados por data de criação):');
    planLimits?.forEach((plan, index) => {
      console.log(`\n${index + 1}. Plan Limit ID: ${plan.id}`);
      console.log(`   Plan ID: ${plan.plan_id}`);
      console.log(`   Limites:`);
      console.log(`     - Agendamentos: ${plan.appointments_limit}`);
      console.log(`     - Clientes: ${plan.clients_limit}`);
      console.log(`     - Serviços: ${plan.services_limit}`);
      console.log(`     - WhatsApp: ${plan.whatsapp_messages_limit}`);
      console.log(`   Período: ${plan.current_period_start} até ${plan.current_period_end}`);
      console.log(`   Criado: ${plan.created_at}`);
      console.log(`   Atualizado: ${plan.updated_at}`);
    });
    
    // 2. Verificar pagamentos
    const { data: payments, error: paymentError } = await supabase
      .from('payments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (paymentError) {
      console.error('❌ Erro ao buscar payments:', paymentError);
    } else {
      console.log('\n💳 PAGAMENTOS (ordenados por data):');
      payments?.forEach((payment, index) => {
        console.log(`\n${index + 1}. Payment ID: ${payment.id}`);
        console.log(`   Plan ID: ${payment.plan_id}`);
        console.log(`   Status: ${payment.status}`);
        console.log(`   Valor: R$ ${payment.amount}`);
        console.log(`   Método: ${payment.payment_method}`);
        console.log(`   Criado: ${payment.created_at}`);
      });
    }
    
    // 3. Verificar planos disponíveis
    const { data: plans, error: plansError } = await supabase
      .from('plans')
      .select('*')
      .order('price', { ascending: true });
    
    if (plansError) {
      console.error('❌ Erro ao buscar plans:', plansError);
    } else {
      console.log('\n📋 PLANOS DISPONÍVEIS:');
      plans?.forEach((plan, index) => {
        console.log(`\n${index + 1}. Plan ID: ${plan.id}`);
        console.log(`   Nome: ${plan.name}`);
        console.log(`   Preço: R$ ${plan.price}`);
        console.log(`   Limites:`);
        console.log(`     - Agendamentos: ${plan.appointments_limit}`);
        console.log(`     - Clientes: ${plan.clients_limit}`);
        console.log(`     - Serviços: ${plan.services_limit}`);
        console.log(`     - WhatsApp: ${plan.whatsapp_messages_limit}`);
      });
    }
    
    // 4. Análise
    console.log('\n🔍 ANÁLISE:');
    
    if (planLimits && planLimits.length > 0) {
      const currentPlan = planLimits[0]; // Mais recente
      console.log(`\n📊 Plan Limit atual (mais recente):`);
      console.log(`   Plan ID: ${currentPlan.plan_id}`);
      console.log(`   Limites: ${currentPlan.appointments_limit} agendamentos, ${currentPlan.whatsapp_messages_limit} WhatsApp`);
      
      // Verificar se há pagamento correspondente
      const matchingPayment = payments?.find(p => p.plan_id === currentPlan.plan_id && p.status === 'completed');
      
      if (matchingPayment) {
        console.log(`\n✅ Pagamento correspondente encontrado:`);
        console.log(`   Payment ID: ${matchingPayment.id}`);
        console.log(`   Status: ${matchingPayment.status}`);
        console.log(`   Data: ${matchingPayment.created_at}`);
      } else {
        console.log(`\n⚠️ Nenhum pagamento 'completed' encontrado para o plan_id: ${currentPlan.plan_id}`);
      }
      
      // Verificar se os limites correspondem ao plano pago
      const planDetails = plans?.find(p => p.id === currentPlan.plan_id);
      if (planDetails) {
        console.log(`\n📋 Detalhes do plano (${planDetails.name}):`);
        console.log(`   Esperado - Agendamentos: ${planDetails.appointments_limit}, WhatsApp: ${planDetails.whatsapp_messages_limit}`);
        console.log(`   Atual - Agendamentos: ${currentPlan.appointments_limit}, WhatsApp: ${currentPlan.whatsapp_messages_limit}`);
        
        const limitsMatch = (
          planDetails.appointments_limit === currentPlan.appointments_limit &&
          planDetails.whatsapp_messages_limit === currentPlan.whatsapp_messages_limit
        );
        
        if (limitsMatch) {
          console.log(`\n✅ Limites estão corretos para o plano ${planDetails.name}`);
        } else {
          console.log(`\n❌ PROBLEMA: Limites não correspondem ao plano ${planDetails.name}!`);
          console.log(`   Necessário atualizar plan_limits com os valores corretos.`);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkUserPlan();