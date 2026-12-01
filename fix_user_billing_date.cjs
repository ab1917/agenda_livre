const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar service role key para acesso completo
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
);

const TARGET_USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function fixUserBillingDate() {
  console.log('🔍 Verificando data de cobrança para usuário específico...\n');
  console.log(`👤 Usuário: ${TARGET_USER_ID}`);
  
  try {
    // 1. Buscar todos os dados relacionados ao usuário
    console.log('\n1. Coletando dados do usuário...');
    
    // Subscription
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    console.log('\n📋 SUBSCRIPTION:');
    if (subError && subError.code !== 'PGRST116') {
      console.error('❌ Erro:', subError);
    } else if (subscription) {
      console.log('✅ Encontrada:');
      console.log(`   ID: ${subscription.id}`);
      console.log(`   Plan: ${subscription.plan_id}`);
      console.log(`   Status: ${subscription.status}`);
      console.log(`   Stripe Subscription: ${subscription.stripe_subscription_id}`);
      console.log(`   Stripe Customer: ${subscription.stripe_customer_id}`);
      console.log(`   Current Period Start: ${subscription.current_period_start}`);
      console.log(`   Current Period End: ${subscription.current_period_end}`);
      console.log(`   Cancel at Period End: ${subscription.cancel_at_period_end}`);
      console.log(`   Created: ${subscription.created_at}`);
    } else {
      console.log('❌ Não encontrada');
    }
    
    // Plan Limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    console.log('\n📊 PLAN_LIMITS:');
    if (planError && planError.code !== 'PGRST116') {
      console.error('❌ Erro:', planError);
    } else if (planLimits) {
      console.log('✅ Encontrado:');
      console.log(`   Plan: ${planLimits.plan_id}`);
      console.log(`   Current Period Start: ${planLimits.current_period_start}`);
      console.log(`   Current Period End: ${planLimits.current_period_end}`);
      console.log(`   Appointments: ${planLimits.appointments_used}/${planLimits.appointments_limit}`);
      console.log(`   WhatsApp: ${planLimits.whatsapp_messages_used}/${planLimits.whatsapp_messages_limit}`);
      console.log(`   Created: ${planLimits.created_at}`);
      console.log(`   Updated: ${planLimits.updated_at}`);
      
      // Analisar a data atual
      if (planLimits.current_period_end) {
        const endDate = new Date(planLimits.current_period_end);
        const now = new Date();
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        
        console.log(`   📅 Data de fim: ${endDate.toLocaleDateString('pt-BR')} (${endDate.toISOString()})`);
        console.log(`   ⏰ Dias restantes: ${daysRemaining}`);
        
        // Verificar se a data faz sentido
        if (endDate.getFullYear() === 2025 && endDate.getMonth() === 6 && endDate.getDate() === 17) {
          console.log('   ⚠️  Data atual: 17 de julho de 2025');
        }
      }
    } else {
      console.log('❌ Não encontrado');
    }
    
    // Stripe Payments
    const { data: stripePayments, error: paymentsError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .order('payment_date', { ascending: false })
      .limit(5);
    
    console.log('\n💳 STRIPE_PAYMENTS:');
    if (paymentsError) {
      console.error('❌ Erro:', paymentsError);
    } else {
      console.log(`✅ Encontrados ${stripePayments?.length || 0} pagamentos:`);
      stripePayments?.forEach((payment, i) => {
        console.log(`   ${i + 1}. Payment Date: ${payment.payment_date}`);
        console.log(`      Amount: R$ ${(payment.amount_cents / 100).toFixed(2)}`);
        console.log(`      Period: ${payment.period_start} → ${payment.period_end}`);
        console.log(`      Next Billing: ${payment.next_billing_date}`);
        console.log(`      Status: ${payment.status}`);
        console.log(`      Plan: ${payment.plan_name}`);
        console.log('');
      });
    }
    
    // 2. Analisar qual deve ser a data correta
    console.log('\n2. Calculando data correta de cobrança...');
    
    let correctBillingDate = null;
    let correctionSource = '';
    
    // Prioridade 1: Último pagamento do Stripe
    if (stripePayments && stripePayments.length > 0) {
      const lastPayment = stripePayments[0];
      const lastPaymentDate = new Date(lastPayment.payment_date);
      
      console.log(`💡 Último pagamento: ${lastPaymentDate.toLocaleDateString('pt-BR')}`);
      
      // Calcular próxima cobrança baseada no último pagamento
      const nextBilling = new Date(lastPaymentDate);
      nextBilling.setMonth(nextBilling.getMonth() + 1);
      
      // Ajustar para o mesmo dia do mês
      const paymentDay = lastPaymentDate.getDate();
      const targetMonth = nextBilling.getMonth();
      const targetYear = nextBilling.getFullYear();
      const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
      const adjustedDay = Math.min(paymentDay, lastDayOfTargetMonth);
      
      correctBillingDate = new Date(targetYear, targetMonth, adjustedDay);
      correctionSource = 'último pagamento Stripe';
      
      console.log(`✅ Data correta baseada no último pagamento: ${correctBillingDate.toLocaleDateString('pt-BR')}`);
    }
    
    // Prioridade 2: Data de criação da subscription
    else if (subscription && subscription.created_at) {
      const createdDate = new Date(subscription.created_at);
      console.log(`💡 Data de criação da subscription: ${createdDate.toLocaleDateString('pt-BR')}`);
      
      // Calcular próxima cobrança baseada na criação
      const now = new Date();
      let nextBilling = new Date(createdDate);
      
      // Avançar mês a mês até encontrar uma data futura
      while (nextBilling <= now) {
        nextBilling.setMonth(nextBilling.getMonth() + 1);
      }
      
      correctBillingDate = nextBilling;
      correctionSource = 'data de criação da subscription';
      
      console.log(`✅ Data correta baseada na criação: ${correctBillingDate.toLocaleDateString('pt-BR')}`);
    }
    
    // Prioridade 3: Data de criação do plan_limits
    else if (planLimits && planLimits.created_at) {
      const createdDate = new Date(planLimits.created_at);
      console.log(`💡 Data de criação do plan_limits: ${createdDate.toLocaleDateString('pt-BR')}`);
      
      const now = new Date();
      let nextBilling = new Date(createdDate);
      
      while (nextBilling <= now) {
        nextBilling.setMonth(nextBilling.getMonth() + 1);
      }
      
      correctBillingDate = nextBilling;
      correctionSource = 'data de criação do plan_limits';
      
      console.log(`✅ Data correta baseada na criação do plan_limits: ${correctBillingDate.toLocaleDateString('pt-BR')}`);
    }
    
    if (!correctBillingDate) {
      console.log('❌ Não foi possível determinar a data correta de cobrança');
      return;
    }
    
    // 3. Aplicar correção
    console.log(`\n3. Aplicando correção baseada em: ${correctionSource}`);
    
    const currentPeriodStart = new Date(correctBillingDate);
    currentPeriodStart.setMonth(currentPeriodStart.getMonth() - 1);
    
    console.log(`📅 Novo período: ${currentPeriodStart.toLocaleDateString('pt-BR')} → ${correctBillingDate.toLocaleDateString('pt-BR')}`);
    
    // Atualizar plan_limits
    if (planLimits) {
      const { error: updatePlanError } = await supabase
        .from('plan_limits')
        .update({
          current_period_start: currentPeriodStart.toISOString(),
          current_period_end: correctBillingDate.toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', TARGET_USER_ID);
      
      if (updatePlanError) {
        console.error('❌ Erro ao atualizar plan_limits:', updatePlanError);
      } else {
        console.log('✅ Plan_limits atualizado com sucesso');
      }
    }
    
    // Atualizar subscription se existir
    if (subscription) {
      const { error: updateSubError } = await supabase
        .from('subscriptions')
        .update({
          current_period_start: currentPeriodStart.toISOString(),
          current_period_end: correctBillingDate.toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', TARGET_USER_ID);
      
      if (updateSubError) {
        console.error('❌ Erro ao atualizar subscription:', updateSubError);
      } else {
        console.log('✅ Subscription atualizada com sucesso');
      }
    }
    
    // Criar/atualizar registro na stripe_payments se não existir
    if (!stripePayments || stripePayments.length === 0) {
      console.log('\n4. Criando registro de pagamento baseado nos dados existentes...');
      
      const { error: insertPaymentError } = await supabase
        .from('stripe_payments')
        .insert({
          user_id: TARGET_USER_ID,
          stripe_payment_intent_id: `corrected_${TARGET_USER_ID}_${Date.now()}`,
          stripe_subscription_id: subscription?.stripe_subscription_id,
          stripe_customer_id: subscription?.stripe_customer_id,
          amount_cents: 7990, // R$ 79,90 para plano Pro
          currency: 'brl',
          status: 'succeeded',
          plan_name: 'Pro',
          billing_period: 'monthly',
          payment_date: currentPeriodStart.toISOString(),
          period_start: currentPeriodStart.toISOString(),
          period_end: correctBillingDate.toISOString(),
          next_billing_date: correctBillingDate.toISOString(),
          stripe_metadata: { 
            corrected: true, 
            source: correctionSource,
            original_date: planLimits?.current_period_end 
          }
        });
      
      if (insertPaymentError) {
        console.error('❌ Erro ao criar registro de pagamento:', insertPaymentError);
      } else {
        console.log('✅ Registro de pagamento criado com sucesso');
      }
    }
    
    console.log('\n🎉 Correção concluída!');
    console.log(`📅 Nova data de cobrança: ${correctBillingDate.toLocaleDateString('pt-BR')}`);
    console.log('🔄 Recarregue a aplicação para ver as mudanças no card.');
    
    // 5. Aplicar a mesma lógica para outros usuários
    console.log('\n5. Verificando outros usuários que podem precisar de correção...');
    
    const { data: allPlanLimits, error: allLimitsError } = await supabase
      .from('plan_limits')
      .select('user_id, current_period_end, created_at')
      .neq('user_id', TARGET_USER_ID)
      .limit(10);
    
    if (!allLimitsError && allPlanLimits) {
      console.log(`\n👥 Encontrados ${allPlanLimits.length} outros usuários`);
      
      for (const userLimit of allPlanLimits) {
        const endDate = new Date(userLimit.current_period_end);
        const now = new Date();
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        
        console.log(`\n👤 Usuário: ${userLimit.user_id.substring(0, 8)}...`);
        console.log(`   Data atual: ${endDate.toLocaleDateString('pt-BR')}`);
        console.log(`   Dias restantes: ${daysRemaining}`);
        
        // Verificar se precisa de correção (datas muito no futuro ou muito no passado)
        if (daysRemaining > 400 || daysRemaining < -30) {
          console.log('   ⚠️  Data suspeita, pode precisar de correção');
          
          // Aplicar correção similar
          const createdDate = new Date(userLimit.created_at);
          let correctedBilling = new Date(createdDate);
          
          while (correctedBilling <= now) {
            correctedBilling.setMonth(correctedBilling.getMonth() + 1);
          }
          
          const correctedStart = new Date(correctedBilling);
          correctedStart.setMonth(correctedStart.getMonth() - 1);
          
          console.log(`   🔧 Correção sugerida: ${correctedBilling.toLocaleDateString('pt-BR')}`);
          
          // Aplicar correção (descomente para executar)
          /*
          const { error: correctionError } = await supabase
            .from('plan_limits')
            .update({
              current_period_start: correctedStart.toISOString(),
              current_period_end: correctedBilling.toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('user_id', userLimit.user_id);
          
          if (!correctionError) {
            console.log('   ✅ Usuário corrigido');
          }
          */
        } else {
          console.log('   ✅ Data parece correta');
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro durante verificação:', error);
  }
}

// Executar a função
fixUserBillingDate();