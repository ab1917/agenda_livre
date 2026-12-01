import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

async function investigateWebhookIssue() {
  console.log('🔍 INVESTIGANDO PROBLEMA DO WEBHOOK\n');
  console.log('=' .repeat(70));
  
  // 1. Verificar dados do profissional
  console.log('\n1️⃣ DADOS DO PROFISSIONAL:');
  const { data: professional, error: profError } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (profError) {
    console.error('❌ Erro ao buscar profissional:', profError);
  } else {
    console.log('✅ Profissional encontrado:');
    console.log(`   - ID: ${professional.id}`);
    console.log(`   - Nome: ${professional.name}`);
    console.log(`   - Plano: ${professional.plan}`);
    console.log(`   - Stripe Customer ID: ${professional.stripe_customer_id || 'NÃO DEFINIDO'}`);
    console.log(`   - Stripe Subscription ID: ${professional.stripe_subscription_id || 'NÃO DEFINIDO'}`);
    console.log(`   - Plan Expires At: ${professional.plan_expires_at || 'NÃO DEFINIDO'}`);
  }
  
  // 2. Verificar assinaturas na tabela subscriptions
  console.log('\n2️⃣ ASSINATURAS NA TABELA subscriptions:');
  const { data: subscriptions, error: subError } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (subError) {
    console.error('❌ Erro ao buscar assinaturas:', subError);
  } else if (!subscriptions || subscriptions.length === 0) {
    console.log('⚠️  NENHUMA assinatura encontrada na tabela subscriptions!');
    console.log('   Isso pode explicar por que o webhook não está funcionando.');
  } else {
    console.log(`✅ ${subscriptions.length} assinatura(s) encontrada(s):`);
    subscriptions.forEach((sub, index) => {
      console.log(`\n   Assinatura ${index + 1}:`);
      console.log(`   - ID: ${sub.id}`);
      console.log(`   - Plan ID: ${sub.plan_id}`);
      console.log(`   - Status: ${sub.status}`);
      console.log(`   - Stripe Customer ID: ${sub.stripe_customer_id || 'NÃO DEFINIDO'}`);
      console.log(`   - Stripe Subscription ID: ${sub.stripe_subscription_id || 'NÃO DEFINIDO'}`);
      console.log(`   - Current Period: ${sub.current_period_start} → ${sub.current_period_end}`);
      console.log(`   - Criada em: ${sub.created_at}`);
    });
  }
  
  // 3. Verificar plan_limits
  console.log('\n3️⃣ CICLOS EM plan_limits:');
  const { data: planLimits, error: limitsError } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(5);
  
  if (limitsError) {
    console.error('❌ Erro ao buscar plan_limits:', limitsError);
  } else if (!planLimits || planLimits.length === 0) {
    console.log('⚠️  NENHUM ciclo encontrado em plan_limits!');
  } else {
    console.log(`✅ ${planLimits.length} ciclo(s) encontrado(s):`);
    planLimits.forEach((limit, index) => {
      console.log(`\n   Ciclo ${index + 1}:`);
      console.log(`   - ID: ${limit.id}`);
      console.log(`   - Plan ID: ${limit.plan_id}`);
      console.log(`   - Período: ${limit.current_period_start} → ${limit.current_period_end}`);
      console.log(`   - Agendamentos: ${limit.appointments_used}/${limit.appointments_limit}`);
      console.log(`   - WhatsApp: ${limit.whatsapp_messages_used}/${limit.whatsapp_messages_limit}`);
      console.log(`   - Criado em: ${limit.created_at}`);
    });
  }
  
  // 4. Verificar planos disponíveis
  console.log('\n4️⃣ PLANOS DISPONÍVEIS:');
  const { data: plans, error: plansError } = await supabase
    .from('plans')
    .select('id, code, name')
    .order('code');
  
  if (plansError) {
    console.error('❌ Erro ao buscar planos:', plansError);
  } else {
    console.log('✅ Planos cadastrados:');
    plans.forEach(plan => {
      console.log(`   - ${plan.code}: ${plan.name} (ID: ${plan.id})`);
    });
  }
  
  // 5. Verificar eventos de webhook (se a tabela existir)
  console.log('\n5️⃣ EVENTOS DE WEBHOOK RECENTES:');
  try {
    const { data: webhookEvents, error: webhookError } = await supabase
      .from('webhook_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (webhookError) {
      console.log('⚠️  Tabela webhook_events não existe ou erro ao buscar:', webhookError.message);
    } else if (!webhookEvents || webhookEvents.length === 0) {
      console.log('⚠️  Nenhum evento de webhook registrado');
    } else {
      console.log(`✅ ${webhookEvents.length} evento(s) recente(s):`);
      webhookEvents.forEach((event, index) => {
        console.log(`\n   Evento ${index + 1}:`);
        console.log(`   - Tipo: ${event.event_type}`);
        console.log(`   - ID: ${event.event_id}`);
        console.log(`   - Criado em: ${event.created_at}`);
      });
    }
  } catch (err) {
    console.log('⚠️  Não foi possível verificar eventos de webhook');
  }
  
  // 6. DIAGNÓSTICO
  console.log('\n' + '='.repeat(70));
  console.log('📊 DIAGNÓSTICO:');
  console.log('='.repeat(70));
  
  const issues = [];
  
  if (!professional?.stripe_customer_id) {
    issues.push('❌ Profissional NÃO tem stripe_customer_id definido');
  }
  
  if (!professional?.stripe_subscription_id) {
    issues.push('❌ Profissional NÃO tem stripe_subscription_id definido');
  }
  
  if (!subscriptions || subscriptions.length === 0) {
    issues.push('❌ CRÍTICO: Nenhuma assinatura na tabela subscriptions');
    issues.push('   → Webhook não consegue encontrar assinatura para atualizar');
    issues.push('   → Isso explica por que o ciclo não é renovado');
  } else {
    const activeSub = subscriptions.find(s => s.status === 'active');
    if (!activeSub) {
      issues.push('⚠️  Nenhuma assinatura com status "active"');
    }
    
    if (subscriptions.length > 1) {
      issues.push(`⚠️  Múltiplas assinaturas encontradas (${subscriptions.length})`);
    }
  }
  
  if (!planLimits || planLimits.length === 0) {
    issues.push('❌ Nenhum ciclo em plan_limits');
  } else {
    const now = new Date();
    const currentCycle = planLimits.find(l => {
      const start = new Date(l.current_period_start);
      const end = new Date(l.current_period_end);
      return now >= start && now <= end;
    });
    
    if (!currentCycle) {
      issues.push('⚠️  Nenhum ciclo ativo no período atual');
    }
  }
  
  if (issues.length === 0) {
    console.log('✅ Nenhum problema crítico detectado');
  } else {
    console.log('\n🚨 PROBLEMAS ENCONTRADOS:\n');
    issues.forEach(issue => console.log(issue));
  }
  
  // 7. RECOMENDAÇÕES
  console.log('\n' + '='.repeat(70));
  console.log('💡 RECOMENDAÇÕES:');
  console.log('='.repeat(70));
  
  if (!subscriptions || subscriptions.length === 0) {
    console.log('\n1. CRIAR ASSINATURA NA TABELA subscriptions:');
    console.log('   O webhook precisa de um registro na tabela subscriptions para funcionar.');
    console.log('   Precisamos criar uma assinatura vinculada a um dos Customer IDs do Stripe:');
    console.log('   - cus_Tq7IC2ZW1mvFzV (assinatura de janeiro - RECOMENDADO)');
    console.log('   - cus_U24ZDeMV1Ruru7 (assinatura de fevereiro tarde)');
    console.log('   - cus_U28d1gWGvxd07w (assinatura de fevereiro noite)');
  }
  
  console.log('\n2. CANCELAR ASSINATURAS DUPLICADAS NO STRIPE:');
  console.log('   - Manter: sub_1SsR3fE6J8OSZPHg757F5KZK (janeiro)');
  console.log('   - Cancelar: sub_1T40QWE6J8OSZPHgJD2IQsh3 (fevereiro tarde)');
  console.log('   - Cancelar: sub_1T44LnE6J8OSZPHg3kg2zb0U (fevereiro noite)');
  
  console.log('\n3. ATUALIZAR PROFISSIONAL COM IDs CORRETOS:');
  console.log('   - stripe_customer_id: cus_Tq7IC2ZW1mvFzV');
  console.log('   - stripe_subscription_id: sub_1SsR3fE6J8OSZPHg757F5KZK');
  
  console.log('\n4. TESTAR WEBHOOK:');
  console.log('   Após correções, simular evento de pagamento no Stripe para validar.');
  
  console.log('\n' + '='.repeat(70));
}

investigateWebhookIssue().catch(console.error);
