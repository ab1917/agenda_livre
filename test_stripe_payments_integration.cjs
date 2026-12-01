const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Testa a integração da nova tabela stripe_payments
 */
async function testStripePaymentsIntegration() {
  console.log('🔍 Testando integração da tabela stripe_payments...\n');
  
  try {
    // 1. Verificar se a tabela existe
    console.log('1. Verificando se a tabela stripe_payments existe...');
    const { data: tableExists, error: tableError } = await supabase
      .from('stripe_payments')
      .select('count', { count: 'exact', head: true });
    
    if (tableError) {
      console.error('❌ Tabela stripe_payments não existe ou há erro de acesso:', tableError.message);
      console.log('\n📝 Execute o script CREATE_STRIPE_PAYMENTS_TABLE.sql no Supabase primeiro.');
      return;
    }
    
    console.log('✅ Tabela stripe_payments existe e está acessível');
    console.log(`   Registros existentes: ${tableExists || 0}\n`);
    
    // 2. Testar função de cálculo de próxima cobrança
    console.log('2. Testando função calculate_next_billing_date...');
    const testDate = '2025-01-15T10:00:00Z';
    
    const { data: nextBillingMonthly, error: monthlyError } = await supabase.rpc('calculate_next_billing_date', {
      last_payment_date: testDate,
      billing_period: 'monthly'
    });
    
    if (monthlyError) {
      console.error('❌ Erro ao testar função monthly:', monthlyError.message);
    } else {
      console.log(`✅ Próxima cobrança mensal: ${nextBillingMonthly}`);
    }
    
    const { data: nextBillingYearly, error: yearlyError } = await supabase.rpc('calculate_next_billing_date', {
      last_payment_date: testDate,
      billing_period: 'yearly'
    });
    
    if (yearlyError) {
      console.error('❌ Erro ao testar função yearly:', yearlyError.message);
    } else {
      console.log(`✅ Próxima cobrança anual: ${nextBillingYearly}\n`);
    }
    
    // 3. Testar registro de pagamento (simulado)
    console.log('3. Testando registro de pagamento simulado...');
    
    // Buscar um usuário existente para teste
    const { data: users, error: usersError } = await supabase
      .from('plan_limits')
      .select('user_id')
      .limit(1);
    
    if (usersError || !users || users.length === 0) {
      console.log('⚠️ Nenhum usuário encontrado para teste de pagamento');
      return;
    }
    
    const testUserId = users[0].user_id;
    console.log(`   Usando usuário de teste: ${testUserId}`);
    
    // Registrar pagamento de teste
    const testPaymentData = {
      p_user_id: testUserId,
      p_stripe_payment_intent_id: `test_payment_${Date.now()}`,
      p_stripe_subscription_id: 'sub_test_123',
      p_stripe_customer_id: 'cus_test_123',
      p_amount_cents: 2990, // R$ 29,90
      p_currency: 'brl',
      p_status: 'succeeded',
      p_plan_id: null,
      p_plan_name: 'Plano Teste',
      p_billing_period: 'monthly',
      p_payment_date: new Date().toISOString(),
      p_stripe_metadata: JSON.stringify({ test: true, source: 'integration_test' })
    };
    
    const { data: paymentId, error: paymentError } = await supabase.rpc('register_stripe_payment', testPaymentData);
    
    if (paymentError) {
      console.error('❌ Erro ao registrar pagamento de teste:', paymentError.message);
    } else {
      console.log(`✅ Pagamento de teste registrado com ID: ${paymentId}`);
      
      // 4. Testar busca do último pagamento
      console.log('\n4. Testando busca do último pagamento...');
      
      const { data: lastPayment, error: lastPaymentError } = await supabase.rpc('get_last_stripe_payment', {
        p_user_id: testUserId
      });
      
      if (lastPaymentError) {
        console.error('❌ Erro ao buscar último pagamento:', lastPaymentError.message);
      } else if (lastPayment && lastPayment.length > 0) {
        const payment = lastPayment[0];
        console.log('✅ Último pagamento encontrado:');
        console.log(`   Data do pagamento: ${payment.payment_date}`);
        console.log(`   Período: ${payment.period_start} → ${payment.period_end}`);
        console.log(`   Próxima cobrança: ${payment.next_billing_date}`);
        console.log(`   Dias até próxima cobrança: ${payment.days_until_next_billing}`);
        console.log(`   Valor: R$ ${(payment.amount_cents / 100).toFixed(2)}`);
        console.log(`   Plano: ${payment.plan_name} (${payment.billing_period})`);
      } else {
        console.log('⚠️ Nenhum pagamento encontrado');
      }
      
      // 5. Limpar dados de teste
      console.log('\n5. Limpando dados de teste...');
      
      const { error: deleteError } = await supabase
        .from('stripe_payments')
        .delete()
        .eq('stripe_payment_intent_id', testPaymentData.p_stripe_payment_intent_id);
      
      if (deleteError) {
        console.error('❌ Erro ao limpar dados de teste:', deleteError.message);
      } else {
        console.log('✅ Dados de teste removidos com sucesso');
      }
    }
    
    console.log('\n🎉 Teste de integração concluído!');
    
  } catch (error) {
    console.error('❌ Erro durante teste de integração:', error);
  }
}

// Executar o teste
testStripePaymentsIntegration();