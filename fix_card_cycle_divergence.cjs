const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar service role key para acesso completo
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
);

const TARGET_USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function fixCardCycleDivergence() {
  console.log('🔧 Corrigindo divergência nos ciclos dos cards...\n');
  console.log(`👤 Usuário: ${TARGET_USER_ID}`);
  
  try {
    // 1. Buscar dados atuais de todas as fontes
    console.log('\n1. Coletando dados de todas as fontes...');
    
    // Subscription
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    // Plan Limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    // Stripe Payments
    const { data: stripePayments, error: paymentsError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .order('payment_date', { ascending: false })
      .limit(1);
    
    console.log('\n📊 DADOS ATUAIS:');
    
    if (subscription) {
      console.log('📋 Subscription:');
      console.log(`   Period: ${subscription.current_period_start} → ${subscription.current_period_end}`);
      if (subscription.current_period_end) {
        const endDate = new Date(subscription.current_period_end);
        const now = new Date();
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        console.log(`   Dias restantes: ${daysRemaining}`);
      }
    }
    
    if (planLimits) {
      console.log('\n📊 Plan Limits:');
      console.log(`   Period: ${planLimits.current_period_start} → ${planLimits.current_period_end}`);
      if (planLimits.current_period_end) {
        const endDate = new Date(planLimits.current_period_end);
        const now = new Date();
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        console.log(`   Dias restantes: ${daysRemaining}`);
      }
    }
    
    if (stripePayments && stripePayments.length > 0) {
      const payment = stripePayments[0];
      console.log('\n💳 Stripe Payment:');
      console.log(`   Payment Date: ${payment.payment_date}`);
      console.log(`   Period: ${payment.period_start} → ${payment.period_end}`);
      console.log(`   Next Billing: ${payment.next_billing_date}`);
      if (payment.next_billing_date) {
        const nextDate = new Date(payment.next_billing_date);
        const now = new Date();
        const daysRemaining = Math.ceil((nextDate - now) / (1000 * 60 * 60 * 24));
        console.log(`   Dias restantes: ${daysRemaining}`);
      }
    }
    
    // 2. Determinar a fonte de verdade (Stripe Payment é mais confiável)
    console.log('\n2. Determinando fonte de verdade...');
    
    let correctPeriodStart, correctPeriodEnd;
    
    if (stripePayments && stripePayments.length > 0) {
      const payment = stripePayments[0];
      correctPeriodStart = payment.period_start;
      correctPeriodEnd = payment.period_end;
      console.log('✅ Usando dados do Stripe Payment (mais confiável)');
    } else if (subscription && subscription.current_period_end) {
      correctPeriodStart = subscription.current_period_start;
      correctPeriodEnd = subscription.current_period_end;
      console.log('✅ Usando dados da Subscription');
    } else {
      console.log('❌ Nenhuma fonte confiável encontrada');
      return;
    }
    
    console.log(`📅 Período correto: ${correctPeriodStart} → ${correctPeriodEnd}`);
    
    // 3. Sincronizar todas as tabelas com o período correto
    console.log('\n3. Sincronizando todas as tabelas...');
    
    // Atualizar subscription
    if (subscription) {
      const { error: updateSubError } = await supabase
        .from('subscriptions')
        .update({
          current_period_start: correctPeriodStart,
          current_period_end: correctPeriodEnd,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', TARGET_USER_ID);
      
      if (updateSubError) {
        console.error('❌ Erro ao atualizar subscription:', updateSubError);
      } else {
        console.log('✅ Subscription sincronizada');
      }
    }
    
    // Atualizar plan_limits
    if (planLimits) {
      const { error: updatePlanError } = await supabase
        .from('plan_limits')
        .update({
          current_period_start: correctPeriodStart,
          current_period_end: correctPeriodEnd,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', TARGET_USER_ID);
      
      if (updatePlanError) {
        console.error('❌ Erro ao atualizar plan_limits:', updatePlanError);
      } else {
        console.log('✅ Plan_limits sincronizado');
      }
    } else {
      console.log('⚠️  Plan_limits não existe, será necessário criar');
    }
    
    // 4. Verificar se os dados estão sincronizados
    console.log('\n4. Verificando sincronização...');
    
    const { data: updatedSub } = await supabase
      .from('subscriptions')
      .select('current_period_start, current_period_end')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    const { data: updatedPlan } = await supabase
      .from('plan_limits')
      .select('current_period_start, current_period_end')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    console.log('\n📊 DADOS APÓS SINCRONIZAÇÃO:');
    
    if (updatedSub) {
      const endDate = new Date(updatedSub.current_period_end);
      const now = new Date();
      const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
      
      console.log('📋 Subscription:');
      console.log(`   Period: ${updatedSub.current_period_start} → ${updatedSub.current_period_end}`);
      console.log(`   Dias restantes: ${daysRemaining}`);
      console.log(`   Data de cobrança: ${endDate.toLocaleDateString('pt-BR')}`);
    }
    
    if (updatedPlan) {
      const endDate = new Date(updatedPlan.current_period_end);
      const now = new Date();
      const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
      
      console.log('\n📊 Plan Limits:');
      console.log(`   Period: ${updatedPlan.current_period_start} → ${updatedPlan.current_period_end}`);
      console.log(`   Dias restantes: ${daysRemaining}`);
      console.log(`   Data de cobrança: ${endDate.toLocaleDateString('pt-BR')}`);
    }
    
    // 5. Verificar se há atraso de pagamento
    if (correctPeriodEnd) {
      const endDate = new Date(correctPeriodEnd);
      const now = new Date();
      const daysOverdue = Math.max(0, Math.ceil((now - endDate) / (1000 * 60 * 60 * 24)));
      
      console.log('\n⚠️  VERIFICAÇÃO DE ATRASO:');
      if (daysOverdue > 0) {
        console.log(`❌ Pagamento em atraso há ${daysOverdue} dias`);
        console.log(`   Data de vencimento: ${endDate.toLocaleDateString('pt-BR')}`);
        
        if (daysOverdue > 5) {
          console.log('🚫 SERVIÇOS BLOQUEADOS (atraso > 5 dias)');
          console.log('   - Novos agendamentos');
          console.log('   - Envio de mensagens WhatsApp');
          console.log('   - Criação de novos clientes');
        } else {
          console.log(`⏰ Período de carência: ${5 - daysOverdue} dias restantes`);
        }
      } else {
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        console.log(`✅ Pagamento em dia (${daysRemaining} dias até vencimento)`);
      }
    }
    
    console.log('\n🎉 Sincronização concluída!');
    console.log('🔄 Recarregue a aplicação para ver os cards sincronizados.');
    
  } catch (error) {
    console.error('❌ Erro durante sincronização:', error);
  }
}

// Executar a função
fixCardCycleDivergence();