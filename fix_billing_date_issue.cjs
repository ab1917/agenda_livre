const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
);

async function fixBillingDateIssue() {
  console.log('🔧 Diagnosticando e corrigindo problema da data de cobrança...\n');
  
  try {
    // 1. Buscar dados da assinatura que está mostrando data incorreta
    console.log('1. Buscando dados da assinatura...');
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .limit(10);
    
    if (subError) {
      console.error('❌ Erro ao buscar assinaturas:', subError);
      return;
    }
    
    console.log(`✅ Encontradas ${subscriptions?.length || 0} assinaturas`);
    
    // 2. Se não há assinaturas, buscar diretamente na plan_limits
    if (!subscriptions || subscriptions.length === 0) {
      console.log('\n2. Nenhuma assinatura encontrada, buscando plan_limits diretamente...');
      
      const { data: planLimitsData, error: planLimitsError } = await supabase
        .from('plan_limits')
        .select('*')
        .limit(10);
      
      if (planLimitsError) {
        console.error('❌ Erro ao buscar plan_limits:', planLimitsError);
        return;
      }
      
      console.log(`✅ Encontrados ${planLimitsData?.length || 0} registros de plan_limits`);
      
      for (const planLimit of planLimitsData || []) {
        console.log(`\n📋 Analisando plan_limits: ${planLimit.user_id}`);
        console.log('Plan ID:', planLimit.plan_id);
        console.log('Current period start:', planLimit.current_period_start);
        console.log('Current period end:', planLimit.current_period_end);
        console.log('Created at:', planLimit.created_at);
        console.log('Updated at:', planLimit.updated_at);
        
        // Verificar se as datas fazem sentido
        if (planLimit.current_period_end) {
          const endDate = new Date(planLimit.current_period_end);
          const now = new Date();
          
          console.log('Data de fim:', endDate.toLocaleDateString('pt-BR'));
          console.log('Data atual:', now.toLocaleDateString('pt-BR'));
          console.log('Dias até o fim:', Math.ceil((endDate - now) / (1000 * 60 * 60 * 24)));
          
          // Se a data está incorreta (31/08 em vez de 01/09), corrigir
          if (endDate.getDate() === 31 && endDate.getMonth() === 7) { // 31 de agosto (mês 7)
            console.log('\n🔧 Data incorreta detectada! Corrigindo para 01/09...');
            
            const correctedEndDate = new Date(2025, 8, 1); // 01 de setembro de 2025
            const correctedStartDate = new Date(2025, 7, 1); // 01 de agosto de 2025
            
            console.log('Nova data de fim:', correctedEndDate.toLocaleDateString('pt-BR'));
            console.log('Nova data de início:', correctedStartDate.toLocaleDateString('pt-BR'));
            
            const { error: updateError } = await supabase
              .from('plan_limits')
              .update({
                current_period_start: correctedStartDate.toISOString(),
                current_period_end: correctedEndDate.toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('user_id', planLimit.user_id);
            
            if (updateError) {
              console.error('❌ Erro ao atualizar plan_limits:', updateError);
            } else {
              console.log('✅ Plan_limits corrigido com sucesso!');
            }
          }
        }
        
        console.log('\n' + '='.repeat(60));
      }
      
      return;
    }
    
    for (const subscription of subscriptions || []) {
      console.log(`\n📋 Analisando assinatura: ${subscription.id}`);
      console.log('User ID:', subscription.user_id);
      console.log('Plan ID:', subscription.plan_id);
      console.log('Status:', subscription.status);
      console.log('Current period start:', subscription.current_period_start);
      console.log('Current period end:', subscription.current_period_end);
      
      // 2. Buscar plan_limits correspondente
      const { data: planLimits, error: planError } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', subscription.user_id)
        .single();
      
      if (planError && planError.code !== 'PGRST116') {
        console.error('❌ Erro ao buscar plan_limits:', planError);
        continue;
      }
      
      if (planLimits) {
        console.log('\n📊 Plan Limits:');
        console.log('Current period start:', planLimits.current_period_start);
        console.log('Current period end:', planLimits.current_period_end);
        console.log('Created at:', planLimits.created_at);
        console.log('Updated at:', planLimits.updated_at);
      }
      
      // 3. Buscar dados de pagamentos do Stripe
      const { data: stripePayments, error: paymentError } = await supabase
        .from('stripe_payments')
        .select('*')
        .eq('user_id', subscription.user_id)
        .order('payment_date', { ascending: false })
        .limit(3);
      
      if (paymentError) {
        console.error('❌ Erro ao buscar pagamentos Stripe:', paymentError);
      } else {
        console.log('\n💳 Pagamentos Stripe:');
        if (stripePayments && stripePayments.length > 0) {
          stripePayments.forEach((payment, index) => {
            console.log(`  Pagamento ${index + 1}:`);
            console.log(`    Data: ${payment.payment_date}`);
            console.log(`    Período: ${payment.period_start} até ${payment.period_end}`);
            console.log(`    Próxima cobrança: ${payment.next_billing_date}`);
            console.log(`    Status: ${payment.status}`);
          });
        } else {
          console.log('  Nenhum pagamento encontrado');
        }
      }
      
      // 4. CORREÇÃO: Calcular a data correta baseada no último pagamento
      if (stripePayments && stripePayments.length > 0) {
        const lastPayment = stripePayments[0];
        const lastPaymentDate = new Date(lastPayment.payment_date);
        
        console.log('\n🔧 Calculando data correta de cobrança...');
        console.log('Último pagamento:', lastPaymentDate.toLocaleDateString('pt-BR'));
        
        // A próxima cobrança deve ser no mesmo dia do próximo mês
        const nextBillingDate = new Date(lastPaymentDate);
        nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
        
        // Ajustar para lidar com meses com diferentes números de dias
        const paymentDay = lastPaymentDate.getDate();
        const targetMonth = nextBillingDate.getMonth();
        const targetYear = nextBillingDate.getFullYear();
        const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
        const adjustedDay = Math.min(paymentDay, lastDayOfTargetMonth);
        
        const correctedNextBilling = new Date(targetYear, targetMonth, adjustedDay);
        const correctedCurrentPeriodStart = new Date(correctedNextBilling);
        correctedCurrentPeriodStart.setMonth(correctedCurrentPeriodStart.getMonth() - 1);
        
        console.log('Data correta da próxima cobrança:', correctedNextBilling.toLocaleDateString('pt-BR'));
        console.log('Período atual deveria ser:', correctedCurrentPeriodStart.toLocaleDateString('pt-BR'), 'até', correctedNextBilling.toLocaleDateString('pt-BR'));
        
        // 5. Atualizar plan_limits com as datas corretas
        if (planLimits) {
          console.log('\n🔄 Atualizando plan_limits com datas corretas...');
          
          const { error: updateError } = await supabase
            .from('plan_limits')
            .update({
              current_period_start: correctedCurrentPeriodStart.toISOString(),
              current_period_end: correctedNextBilling.toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('user_id', subscription.user_id);
          
          if (updateError) {
            console.error('❌ Erro ao atualizar plan_limits:', updateError);
          } else {
            console.log('✅ Plan_limits atualizado com sucesso');
          }
        }
        
        // 6. Atualizar stripe_payments se necessário
        if (lastPayment.next_billing_date !== correctedNextBilling.toISOString()) {
          console.log('\n🔄 Atualizando stripe_payments com data correta...');
          
          const { error: updatePaymentError } = await supabase
            .from('stripe_payments')
            .update({
              next_billing_date: correctedNextBilling.toISOString(),
              period_end: correctedNextBilling.toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', lastPayment.id);
          
          if (updatePaymentError) {
            console.error('❌ Erro ao atualizar stripe_payments:', updatePaymentError);
          } else {
            console.log('✅ Stripe_payments atualizado com sucesso');
          }
        }
      } else {
        console.log('\n⚠️ Sem dados de pagamento para calcular data correta');
        
        // Se não há pagamentos, usar a data de criação da plan_limits como base
        if (planLimits && planLimits.created_at) {
          const createdDate = new Date(planLimits.created_at);
          console.log('Data de criação da plan_limits:', createdDate.toLocaleDateString('pt-BR'));
          
          // Calcular próxima cobrança baseada na data de criação
          const now = new Date();
          let nextBillingDate = new Date(createdDate);
          
          // Avançar mês a mês até encontrar uma data futura
          while (nextBillingDate <= now) {
            nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
          }
          
          const currentPeriodStart = new Date(nextBillingDate);
          currentPeriodStart.setMonth(currentPeriodStart.getMonth() - 1);
          
          console.log('Próxima cobrança calculada:', nextBillingDate.toLocaleDateString('pt-BR'));
          
          // Atualizar plan_limits
          const { error: updateError } = await supabase
            .from('plan_limits')
            .update({
              current_period_start: currentPeriodStart.toISOString(),
              current_period_end: nextBillingDate.toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('user_id', subscription.user_id);
          
          if (updateError) {
            console.error('❌ Erro ao atualizar plan_limits:', updateError);
          } else {
            console.log('✅ Plan_limits atualizado baseado na data de criação');
          }
        }
      }
      
      console.log('\n' + '='.repeat(60));
    }
    
    console.log('\n✅ Diagnóstico e correção concluídos!');
    console.log('🔄 Recarregue a página para ver as datas corretas.');
    
  } catch (error) {
    console.error('❌ Erro durante o diagnóstico:', error);
  }
}

// Executar a função
fixBillingDateIssue();