const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function debugSubscriptionCardDate() {
  console.log('🔍 Debugando data do card de assinatura...');
  console.log('User ID:', USER_ID);
  
  try {
    // 1. Buscar dados da subscription
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', USER_ID)
      .single();
    
    console.log('\n💳 DADOS DA SUBSCRIPTION:');
    if (subscription) {
      console.log('ID:', subscription.id);
      console.log('Status:', subscription.status);
      console.log('Plan ID:', subscription.plan_id);
      console.log('current_period_start:', subscription.current_period_start);
      console.log('current_period_end:', subscription.current_period_end);
      console.log('cancel_at_period_end:', subscription.cancel_at_period_end);
      console.log('created_at:', subscription.created_at);
    } else {
      console.log('❌ Subscription não encontrada');
    }
    
    // 2. Buscar dados do plan_limits mais recente
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false })
      .limit(1);
    
    console.log('\n📊 DADOS DO PLAN_LIMITS (MAIS RECENTE):');
    if (planLimits && planLimits.length > 0) {
      const plan = planLimits[0];
      console.log('ID:', plan.id);
      console.log('current_period_start:', plan.current_period_start);
      console.log('current_period_end:', plan.current_period_end);
      console.log('created_at:', plan.created_at);
      console.log('updated_at:', plan.updated_at);
    } else {
      console.log('❌ Plan limits não encontrado');
    }
    
    // 3. Buscar dados da tabela stripe_payments
    const { data: stripePayments } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false })
      .limit(1);
    
    console.log('\n💰 DADOS DO STRIPE_PAYMENTS (MAIS RECENTE):');
    if (stripePayments && stripePayments.length > 0) {
      const payment = stripePayments[0];
      console.log('ID:', payment.id);
      console.log('payment_date:', payment.payment_date);
      console.log('period_start:', payment.period_start);
      console.log('period_end:', payment.period_end);
      console.log('next_billing_date:', payment.next_billing_date);
      console.log('status:', payment.status);
    } else {
      console.log('❌ Nenhum pagamento Stripe encontrado');
    }
    
    // 4. Simular o cálculo que o card está fazendo
    console.log('\n🧮 SIMULANDO CÁLCULO DO CARD:');
    
    if (subscription && planLimits && planLimits.length > 0) {
      const plan = planLimits[0];
      
      console.log('Dados usados para cálculo:');
      console.log('- subscription.current_period_end:', subscription.current_period_end);
      console.log('- planLimits.current_period_end:', plan.current_period_end);
      
      // Simular a função calculateSubscriptionCycle
      const endDate = plan.current_period_end || subscription.current_period_end;
      console.log('- Data de fim escolhida:', endDate);
      
      if (endDate) {
        const date = new Date(endDate);
        console.log('- Data parseada:', date);
        console.log('- Data formatada (pt-BR):', date.toLocaleDateString('pt-BR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }));
        
        // Calcular dias restantes
        const now = new Date();
        const diffTime = date.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        console.log('- Dias restantes:', diffDays);
        
        // Verificar se é próxima cobrança ou acesso até
        const isNextBilling = !subscription.cancel_at_period_end;
        console.log('- Tipo de data:', isNextBilling ? 'Próxima cobrança' : 'Acesso até');
      }
    }
    
    // 5. Verificar qual data deveria ser mostrada
    console.log('\n✅ ANÁLISE FINAL:');
    
    if (planLimits && planLimits.length > 0) {
      const plan = planLimits[0];
      const correctEndDate = plan.current_period_end;
      
      if (correctEndDate) {
        const date = new Date(correctEndDate);
        console.log('Data correta que deveria aparecer:', date.toLocaleDateString('pt-BR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }));
        
        console.log('Período correto:', plan.current_period_start?.split('T')[0], 'até', plan.current_period_end?.split('T')[0]);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

debugSubscriptionCardDate();