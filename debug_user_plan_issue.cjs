const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugUserPlanIssue() {
  const userId = '7498c2be-af39-4e8b-b087-2a08a15cbb47';
  
  console.log('🔍 Investigando usuário:', userId);
  console.log('=' .repeat(60));
  
  try {
    // 1. Buscar dados do usuário
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
      return;
    }
    
    console.log('👤 Usuário encontrado:');
    console.log('  - ID:', user.id);
    console.log('  - Email:', user.email);
    console.log('  - Nome:', user.full_name);
    console.log('');
    
    // 2. Buscar dados do profissional
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
      return;
    }
    
    console.log('👨‍💼 Profissional encontrado:');
    console.log('  - ID:', professional.id);
    console.log('  - Plano:', professional.plan);
    console.log('  - Status:', professional.status);
    console.log('');
    
    // 3. Buscar assinaturas ativas
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('professional_id', professional.id)
      .order('created_at', { ascending: false });
    
    if (subError) {
      console.error('❌ Erro ao buscar assinaturas:', subError);
    } else {
      console.log('💳 Assinaturas encontradas:', subscriptions.length);
      subscriptions.forEach((sub, index) => {
        console.log(`  Assinatura ${index + 1}:`);
        console.log('    - ID:', sub.id);
        console.log('    - Status:', sub.status);
        console.log('    - Plano:', sub.plan_name);
        console.log('    - Preço:', sub.price);
        console.log('    - Período atual termina:', sub.current_period_end);
        console.log('    - Criada em:', sub.created_at);
        console.log('    - Atualizada em:', sub.updated_at);
        console.log('');
      });
    }
    
    // 4. Buscar limites do plano
    const { data: planLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('professional_id', professional.id)
      .single();
    
    if (limitsError) {
      console.error('❌ Erro ao buscar limites do plano:', limitsError);
    } else {
      console.log('📊 Limites do plano:');
      console.log('  - Nome do plano:', planLimits.plan_name);
      console.log('  - Limite de agendamentos:', planLimits.appointment_limit);
      console.log('  - Limite de WhatsApp:', planLimits.whatsapp_limit);
      console.log('  - Criado em:', planLimits.created_at);
      console.log('  - Atualizado em:', planLimits.updated_at);
      console.log('');
    }
    
    // 5. Simular a lógica do PlanSummaryCard
    console.log('🧮 Simulando lógica do PlanSummaryCard:');
    console.log('=' .repeat(40));
    
    const activeSubscription = subscriptions?.find(sub => 
      sub.status === 'active' && 
      sub.current_period_end && 
      new Date(sub.current_period_end) > new Date()
    );
    
    const isPaidPlan = activeSubscription && 
      activeSubscription.status === 'active' && 
      activeSubscription.price > 0 && 
      activeSubscription.current_period_end && 
      new Date(activeSubscription.current_period_end) > new Date();
    
    const planName = isPaidPlan 
      ? activeSubscription.plan_name 
      : planLimits?.plan_name || 'Free';
    
    const planStatus = isPaidPlan ? 'Ativo' : '';
    
    console.log('  - Assinatura ativa encontrada:', !!activeSubscription);
    if (activeSubscription) {
      console.log('    - Status:', activeSubscription.status);
      console.log('    - Preço:', activeSubscription.price);
      console.log('    - Expira em:', activeSubscription.current_period_end);
      console.log('    - Data válida:', new Date(activeSubscription.current_period_end) > new Date());
    }
    console.log('  - É plano pago?', isPaidPlan);
    console.log('  - Nome do plano exibido:', planName);
    console.log('  - Status do plano:', planStatus || 'Sem status');
    console.log('');
    
    // 6. Análise do problema
    console.log('🔍 Análise do problema:');
    console.log('=' .repeat(40));
    
    if (professional.plan === 'start' && planLimits?.plan_name === 'free') {
      console.log('❌ PROBLEMA IDENTIFICADO:');
      console.log('  - O profissional tem plano "start" na tabela professionals');
      console.log('  - Mas os plan_limits mostram "free"');
      console.log('  - Isso indica inconsistência nos dados');
      
      if (!activeSubscription) {
        console.log('  - Não há assinatura ativa, o que pode explicar o problema');
        console.log('  - Recomendação: Verificar se deve haver uma assinatura ativa');
      }
    }
    
    if (subscriptions && subscriptions.length > 0) {
      const hasActiveSubscription = subscriptions.some(sub => sub.status === 'active');
      if (!hasActiveSubscription) {
        console.log('⚠️  Nenhuma assinatura com status "active" encontrada');
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugUserPlanIssue();