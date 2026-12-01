import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function auditAllSubscriptions() {
  console.log('🔍 AUDITORIA COMPLETA DE ASSINATURAS\n');
  console.log('=' .repeat(70));
  
  // 1. Buscar todas as assinaturas ativas
  console.log('\n1️⃣ Buscando todas as assinaturas ativas...');
  
  const { data: subscriptions, error: subError } = await supabase
    .from('subscriptions')
    .select(`
      id,
      user_id,
      plan_id,
      status,
      stripe_customer_id,
      stripe_subscription_id,
      current_period_start,
      current_period_end,
      created_at
    `)
    .eq('status', 'active')
    .order('created_at', { ascending: false });
  
  if (subError) {
    console.error('❌ Erro ao buscar assinaturas:', subError);
    return;
  }
  
  console.log(`✅ ${subscriptions.length} assinatura(s) ativa(s) encontrada(s)\n`);
  
  // 2. Para cada assinatura, verificar consistência
  const issues = [];
  const now = new Date();
  
  for (const sub of subscriptions) {
    const problems = [];
    
    // Verificar se tem customer_id e subscription_id
    if (!sub.stripe_customer_id) {
      problems.push('Sem stripe_customer_id');
    }
    if (!sub.stripe_subscription_id) {
      problems.push('Sem stripe_subscription_id');
    }
    
    // Verificar se o período está correto
    const periodEnd = new Date(sub.current_period_end);
    const daysUntilEnd = Math.ceil((periodEnd - now) / (1000 * 60 * 60 * 24));
    
    if (daysUntilEnd < 0) {
      problems.push(`Período expirado há ${Math.abs(daysUntilEnd)} dias`);
    }
    
    // Verificar se existe plan_limits correspondente
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('id, current_period_start, current_period_end')
      .eq('user_id', sub.user_id)
      .single();
    
    if (!planLimits) {
      problems.push('Sem plan_limits');
    } else {
      // Verificar se as datas batem
      const subStart = new Date(sub.current_period_start).getTime();
      const subEnd = new Date(sub.current_period_end).getTime();
      const limitStart = new Date(planLimits.current_period_start).getTime();
      const limitEnd = new Date(planLimits.current_period_end).getTime();
      
      if (Math.abs(subStart - limitStart) > 86400000) { // Diferença > 1 dia
        problems.push('Datas de início não batem');
      }
      if (Math.abs(subEnd - limitEnd) > 86400000) {
        problems.push('Datas de fim não batem');
      }
    }
    
    // Verificar profissional
    const { data: professional } = await supabase
      .from('professionals')
      .select('plan, plan_expires_at')
      .eq('user_id', sub.user_id)
      .single();
    
    if (!professional) {
      problems.push('Profissional não encontrado');
    } else {
      if (!professional.plan_expires_at) {
        problems.push('Sem plan_expires_at');
      } else {
        const profExpires = new Date(professional.plan_expires_at).getTime();
        const subExpires = new Date(sub.current_period_end).getTime();
        
        if (Math.abs(profExpires - subExpires) > 86400000) {
          problems.push('Data de expiração não bate');
        }
      }
    }
    
    if (problems.length > 0) {
      issues.push({
        user_id: sub.user_id,
        subscription_id: sub.id,
        stripe_subscription_id: sub.stripe_subscription_id,
        problems,
        daysUntilEnd
      });
    }
  }
  
  // 3. Relatório
  console.log('=' .repeat(70));
  console.log('📊 RELATÓRIO DE AUDITORIA');
  console.log('=' .repeat(70));
  
  if (issues.length === 0) {
    console.log('\n✅ Nenhum problema encontrado! Todas as assinaturas estão consistentes.');
  } else {
    console.log(`\n⚠️  ${issues.length} assinatura(s) com problema(s):\n`);
    
    issues.forEach((issue, index) => {
      console.log(`${index + 1}. User ID: ${issue.user_id}`);
      console.log(`   Subscription ID: ${issue.subscription_id}`);
      console.log(`   Stripe Subscription: ${issue.stripe_subscription_id || 'N/A'}`);
      console.log(`   Dias até expirar: ${issue.daysUntilEnd}`);
      console.log(`   Problemas:`);
      issue.problems.forEach(p => console.log(`   - ${p}`));
      console.log('');
    });
  }
  
  // 4. Verificar duplicatas por email
  console.log('=' .repeat(70));
  console.log('🔍 VERIFICANDO DUPLICATAS POR EMAIL');
  console.log('=' .repeat(70));
  
  const emailGroups = {};
  
  for (const sub of subscriptions) {
    // Buscar email do usuário
    const { data: user } = await supabase
      .from('users')
      .select('email')
      .eq('id', sub.user_id)
      .single();
    
    if (user?.email) {
      if (!emailGroups[user.email]) {
        emailGroups[user.email] = [];
      }
      emailGroups[user.email].push({
        subscription_id: sub.id,
        stripe_subscription_id: sub.stripe_subscription_id,
        created_at: sub.created_at
      });
    }
  }
  
  const duplicates = Object.entries(emailGroups).filter(([email, subs]) => subs.length > 1);
  
  if (duplicates.length === 0) {
    console.log('\n✅ Nenhuma duplicata encontrada');
  } else {
    console.log(`\n⚠️  ${duplicates.length} email(s) com múltiplas assinaturas:\n`);
    
    duplicates.forEach(([email, subs]) => {
      console.log(`📧 ${email}: ${subs.length} assinaturas`);
      subs.forEach((sub, index) => {
        console.log(`   ${index + 1}. ${sub.stripe_subscription_id || 'N/A'} (criada em ${sub.created_at})`);
      });
      console.log('');
    });
  }
  
  console.log('=' .repeat(70));
  console.log('✅ AUDITORIA CONCLUÍDA');
  console.log('=' .repeat(70));
}

auditAllSubscriptions().catch(console.error);
