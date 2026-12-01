const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function verifyUserSubscription() {
  try {
    const userId = 'aa3f6c17-202f-481a-b040-feeae9118d33';
    
    console.log('🔍 Verificando assinatura do usuário...');
    console.log(`👤 User ID: ${userId}`);
    console.log('=' .repeat(60));
    
    // Buscar dados do usuário
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('id', userId)
      .single();
    
    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
      return;
    }
    
    if (!user) {
      console.log('❌ Usuário não encontrado');
      return;
    }
    
    console.log('👤 Dados do usuário:');
    console.log(`- Email: ${user.email}`);
    console.log(`- Nome: ${user.name}`);
    
    // Buscar assinatura do usuário
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans:plan_id(code, name, price)
      `)
      .eq('user_id', userId)
      .single();
    
    if (subError) {
      console.error('❌ Erro ao buscar assinatura:', subError);
      return;
    }
    
    if (!subscription) {
      console.log('⚠️ Nenhuma assinatura encontrada para este usuário');
      return;
    }
    
    console.log('\n📋 Dados da assinatura:');
    console.log(`- Plano: ${subscription.plans.code} (${subscription.plans.name})`);
    console.log(`- Preço: R$ ${subscription.plans.price}`);
    console.log(`- Status: ${subscription.status}`);
    console.log(`- Stripe Customer ID: ${subscription.stripe_customer_id}`);
    console.log(`- Stripe Subscription ID: ${subscription.stripe_subscription_id}`);
    console.log(`- Criado em: ${subscription.created_at}`);
    console.log(`- Atualizado em: ${subscription.updated_at}`);
    
    // Verificar se o plano mudou de FREE para START
    if (subscription.plans.code === 'START' && subscription.status === 'active') {
      console.log('\n🎉 SUCESSO! O plano foi atualizado corretamente de FREE para START!');
      console.log('✅ A assinatura está ativa');
      console.log('✅ O webhook funcionou corretamente');
    } else {
      console.log('\n⚠️ O plano ainda não foi atualizado corretamente');
      console.log(`- Plano atual: ${subscription.plans.code}`);
      console.log(`- Status: ${subscription.status}`);
    }
    
    // Verificar limites do plano
    const { data: limits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId);
    
    if (!limitsError && limits && limits.length > 0) {
      console.log('\n📊 Limites do plano:');
      limits.forEach(limit => {
        console.log(`- ${limit.limit_type}: ${limit.limit_value} (usado: ${limit.current_usage})`);
      });
    } else {
      console.log('\n⚠️ Nenhum limite de plano encontrado');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

verifyUserSubscription();