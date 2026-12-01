const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  'https://oujlbmfqsgwsxddgualz.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'
);

const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1'; // SafertyBr79
const PROFESSIONAL_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

async function debugSubscriptionIssue() {
  console.log('🔍 Investigando inconsistência do plano do usuário SafertyBr79');
  console.log('User ID:', USER_ID);
  console.log('Professional ID:', PROFESSIONAL_ID);
  console.log('\n' + '='.repeat(80));

  try {
    // 1. Verificar dados do profissional
    console.log('\n1. 📋 DADOS DO PROFISSIONAL:');
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', PROFESSIONAL_ID)
      .single();

    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
    } else {
      console.log('✅ Profissional encontrado:');
      console.log(`   Nome: ${professional.name}`);
      console.log(`   Plano: ${professional.plan}`);
      console.log(`   User ID: ${professional.user_id}`);
      console.log(`   Ativo: ${professional.is_active}`);
      console.log(`   Criado em: ${professional.created_at}`);
      console.log(`   Atualizado em: ${professional.updated_at}`);
    }

    // 2. Verificar todas as assinaturas do usuário
    console.log('\n2. 💳 TODAS AS ASSINATURAS DO USUÁRIO:');
    const { data: allSubscriptions, error: allSubsError } = await supabase
      .from('subscriptions')
      .select(`
        id,
        user_id,
        plan_id,
        status,
        stripe_subscription_id,
        current_period_start,
        current_period_end,
        cancel_at_period_end,
        created_at,
        updated_at,
        plans(code, name, price)
      `)
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false });

    if (allSubsError) {
      console.error('❌ Erro ao buscar assinaturas:', allSubsError);
    } else {
      console.log(`✅ Total de assinaturas encontradas: ${allSubscriptions.length}`);
      
      if (allSubscriptions.length === 0) {
        console.log('   📝 Nenhuma assinatura encontrada para este usuário.');
      } else {
        allSubscriptions.forEach((sub, index) => {
          console.log(`\n   📄 Assinatura ${index + 1}:`);
          console.log(`      ID: ${sub.id}`);
          console.log(`      Plano: ${sub.plans?.name || 'N/A'} (${sub.plans?.code || sub.plan_id})`);
          console.log(`      Status: ${sub.status}`);
          console.log(`      Stripe ID: ${sub.stripe_subscription_id || 'N/A'}`);
          console.log(`      Período: ${sub.current_period_start} até ${sub.current_period_end}`);
          console.log(`      Cancelar no fim do período: ${sub.cancel_at_period_end}`);
          console.log(`      Criada em: ${sub.created_at}`);
          console.log(`      Atualizada em: ${sub.updated_at}`);
        });
      }
    }

    // 3. Verificar assinaturas ativas especificamente
    console.log('\n3. 🟢 ASSINATURAS ATIVAS:');
    const { data: activeSubscriptions, error: activeSubsError } = await supabase
      .from('subscriptions')
      .select(`
        id,
        plan_id,
        status,
        current_period_end,
        cancel_at_period_end,
        plans(code, name, price)
      `)
      .eq('user_id', USER_ID)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);

    if (activeSubsError) {
      console.error('❌ Erro ao buscar assinaturas ativas:', activeSubsError);
    } else {
      console.log(`✅ Assinaturas ativas encontradas: ${activeSubscriptions.length}`);
      
      if (activeSubscriptions.length === 0) {
        console.log('   📝 Nenhuma assinatura ativa encontrada.');
      } else {
        activeSubscriptions.forEach((sub, index) => {
          console.log(`\n   🟢 Assinatura ativa ${index + 1}:`);
          console.log(`      ID: ${sub.id}`);
          console.log(`      Plano: ${sub.plans?.name || 'N/A'} (${sub.plans?.code || sub.plan_id})`);
          console.log(`      Status: ${sub.status}`);
          console.log(`      Fim do período: ${sub.current_period_end}`);
          console.log(`      Cancelar no fim: ${sub.cancel_at_period_end}`);
        });
      }
    }

    // 4. Testar a função RPC get_user_plan_limits
    console.log('\n4. 🔧 FUNÇÃO RPC get_user_plan_limits:');
    const { data: planLimits, error: rpcError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: USER_ID });

    if (rpcError) {
      console.error('❌ Erro na função RPC:', rpcError);
    } else {
      console.log('✅ Limites do plano retornados pela RPC:');
      console.log('   Dados completos:', JSON.stringify(planLimits, null, 2));
    }

    // 5. Verificar tabela de planos
    console.log('\n5. 📊 PLANOS DISPONÍVEIS:');
    const { data: plans, error: plansError } = await supabase
      .from('plans')
      .select('*')
      .order('price', { ascending: true });

    if (plansError) {
      console.error('❌ Erro ao buscar planos:', plansError);
    } else {
      console.log(`✅ Total de planos encontrados: ${plans.length}`);
      plans.forEach(plan => {
        console.log(`   📋 ${plan.name} (${plan.code}): R$ ${plan.price}`);
      });
    }

    // 6. Verificar se há alguma inconsistência nos dados
    console.log('\n6. 🔍 ANÁLISE DE INCONSISTÊNCIAS:');
    
    if (professional && activeSubscriptions) {
      const professionalPlan = professional.plan;
      const hasActiveSubscription = activeSubscriptions.length > 0;
      const activePlan = hasActiveSubscription ? activeSubscriptions[0].plans?.code : null;
      
      console.log(`   Plano no perfil profissional: ${professionalPlan}`);
      console.log(`   Tem assinatura ativa: ${hasActiveSubscription}`);
      console.log(`   Plano da assinatura ativa: ${activePlan || 'N/A'}`);
      
      if (professionalPlan === 'free' && hasActiveSubscription) {
        console.log('   ⚠️  INCONSISTÊNCIA DETECTADA:');
        console.log('      - O profissional tem plano "free" mas possui assinatura ativa!');
        console.log('      - Isso pode explicar por que o card mostra "Plano Start ativo"');
        console.log('      - A interface pode estar priorizando a assinatura ativa sobre o campo "plan" do profissional');
      } else if (professionalPlan !== 'free' && !hasActiveSubscription) {
        console.log('   ⚠️  INCONSISTÊNCIA DETECTADA:');
        console.log('      - O profissional tem plano pago mas não possui assinatura ativa!');
      } else {
        console.log('   ✅ Dados consistentes entre profissional e assinaturas.');
      }
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }

  console.log('\n' + '='.repeat(80));
  console.log('🏁 Investigação concluída!');
}

debugSubscriptionIssue();