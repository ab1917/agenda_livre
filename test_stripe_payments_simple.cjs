const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Teste simples da tabela stripe_payments
 */
async function testStripePaymentsSimple() {
  console.log('🔍 Testando tabela stripe_payments (versão simples)...\n');
  
  try {
    // 1. Verificar se a tabela existe
    console.log('1. Verificando tabela...');
    const { data: tableCheck, error: tableError } = await supabase
      .from('stripe_payments')
      .select('count', { count: 'exact', head: true });
    
    if (tableError) {
      console.error('❌ Erro ao acessar tabela:', tableError.message);
      console.log('\n💡 Execute o script CLEAN_AND_RECREATE_STRIPE_PAYMENTS.sql no Supabase');
      return;
    }
    
    console.log(`✅ Tabela existe com ${tableCheck || 0} registros\n`);
    
    // 2. Testar inserção manual simples
    console.log('2. Testando inserção manual...');
    
    // Buscar um usuário para teste
    const { data: users, error: usersError } = await supabase
      .from('plan_limits')
      .select('user_id')
      .limit(1);
    
    if (usersError || !users || users.length === 0) {
      console.log('⚠️ Nenhum usuário encontrado para teste');
      return;
    }
    
    const testUserId = users[0].user_id;
    const testPaymentId = `test_${Date.now()}`;
    
    // Inserir pagamento de teste
    const { data: insertResult, error: insertError } = await supabase
      .from('stripe_payments')
      .insert({
        user_id: testUserId,
        stripe_payment_intent_id: testPaymentId,
        amount_cents: 2990,
        currency: 'brl',
        status: 'succeeded',
        plan_name: 'Plano Teste',
        billing_period: 'monthly',
        payment_date: new Date().toISOString(),
        period_start: new Date().toISOString(),
        period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // +30 dias
        next_billing_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        stripe_metadata: { test: true }
      })
      .select();
    
    if (insertError) {
      console.error('❌ Erro ao inserir:', insertError.message);
    } else {
      console.log('✅ Pagamento inserido com sucesso');
      console.log(`   ID: ${insertResult[0].id}`);
      console.log(`   Usuário: ${insertResult[0].user_id}`);
      console.log(`   Valor: R$ ${(insertResult[0].amount_cents / 100).toFixed(2)}`);
    }
    
    // 3. Testar consulta
    console.log('\n3. Testando consulta...');
    
    const { data: queryResult, error: queryError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', testUserId)
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (queryError) {
      console.error('❌ Erro ao consultar:', queryError.message);
    } else if (queryResult && queryResult.length > 0) {
      const payment = queryResult[0];
      console.log('✅ Consulta realizada com sucesso');
      console.log(`   Último pagamento: ${payment.payment_date}`);
      console.log(`   Status: ${payment.status}`);
      console.log(`   Próxima cobrança: ${payment.next_billing_date}`);
    } else {
      console.log('⚠️ Nenhum pagamento encontrado');
    }
    
    // 4. Limpar dados de teste
    console.log('\n4. Limpando dados de teste...');
    
    const { error: deleteError } = await supabase
      .from('stripe_payments')
      .delete()
      .eq('stripe_payment_intent_id', testPaymentId);
    
    if (deleteError) {
      console.error('❌ Erro ao limpar:', deleteError.message);
    } else {
      console.log('✅ Dados de teste removidos');
    }
    
    console.log('\n🎉 Teste concluído com sucesso!');
    console.log('\n📝 Próximos passos:');
    console.log('   1. Execute CREATE_STRIPE_PAYMENT_FUNCTIONS.sql para criar as funções');
    console.log('   2. Configure o webhook do Stripe para atualizar automaticamente');
    console.log('   3. Execute a migração dos dados existentes se necessário');
    
  } catch (error) {
    console.error('❌ Erro durante teste:', error);
  }
}

// Executar teste
testStripePaymentsSimple();