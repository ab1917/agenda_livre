import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const userId = '612985af-b040-4c72-8d78-ccbe038973b1'; // SafetyBr79

async function testWebhookFix() {
  console.log('🧪 TESTANDO CORREÇÃO DO WEBHOOK\n');
  console.log('=' .repeat(70));
  
  console.log('\n📋 CHECKLIST DE VALIDAÇÃO:\n');
  
  const checks = [];
  
  // 1. Verificar se profissional tem IDs do Stripe
  console.log('1️⃣ Verificando IDs do Stripe no profissional...');
  
  const { data: professional } = await supabase
    .from('professionals')
    .select('plan, plan_expires_at')
    .eq('user_id', userId)
    .single();
  
  if (professional?.plan_expires_at) {
    console.log('   ✅ plan_expires_at definido:', professional.plan_expires_at);
    checks.push({ name: 'plan_expires_at', status: 'OK' });
  } else {
    console.log('   ❌ plan_expires_at NÃO definido');
    checks.push({ name: 'plan_expires_at', status: 'FAIL' });
  }
  
  // 2. Verificar subscription
  console.log('\n2️⃣ Verificando subscription...');
  
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (!subscription) {
    console.log('   ❌ Subscription não encontrada');
    checks.push({ name: 'subscription', status: 'FAIL' });
  } else {
    console.log('   ✅ Subscription encontrada');
    console.log('   - Status:', subscription.status);
    console.log('   - Customer ID:', subscription.stripe_customer_id || 'N/A');
    console.log('   - Subscription ID:', subscription.stripe_subscription_id || 'N/A');
    
    if (subscription.stripe_customer_id && subscription.stripe_subscription_id) {
      checks.push({ name: 'subscription_ids', status: 'OK' });
    } else {
      checks.push({ name: 'subscription_ids', status: 'WARN' });
    }
    
    // Verificar período
    const periodStart = new Date(subscription.current_period_start);
    const periodEnd = new Date(subscription.current_period_end);
    const now = new Date();
    
    console.log('   - Período:', periodStart.toISOString().split('T')[0], '→', periodEnd.toISOString().split('T')[0]);
    
    if (now >= periodStart && now <= periodEnd) {
      console.log('   ✅ Período está ativo');
      checks.push({ name: 'subscription_period', status: 'OK' });
    } else if (now > periodEnd) {
      console.log('   ⚠️  Período expirado');
      checks.push({ name: 'subscription_period', status: 'WARN' });
    } else {
      console.log('   ⚠️  Período ainda não começou');
      checks.push({ name: 'subscription_period', status: 'WARN' });
    }
  }
  
  // 3. Verificar plan_limits
  console.log('\n3️⃣ Verificando plan_limits...');
  
  const { data: planLimits } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  
  if (!planLimits) {
    console.log('   ❌ plan_limits não encontrado');
    checks.push({ name: 'plan_limits', status: 'FAIL' });
  } else {
    console.log('   ✅ plan_limits encontrado');
    
    const periodStart = new Date(planLimits.current_period_start);
    const periodEnd = new Date(planLimits.current_period_end);
    const now = new Date();
    
    console.log('   - Período:', periodStart.toISOString().split('T')[0], '→', periodEnd.toISOString().split('T')[0]);
    console.log('   - Agendamentos:', planLimits.appointments_used, '/', planLimits.appointments_limit);
    console.log('   - WhatsApp:', planLimits.whatsapp_messages_used, '/', planLimits.whatsapp_messages_limit);
    
    if (now >= periodStart && now <= periodEnd) {
      console.log('   ✅ Período está ativo');
      checks.push({ name: 'plan_limits_period', status: 'OK' });
      
      // Calcular dias restantes
      const daysRemaining = Math.ceil((periodEnd - now) / (1000 * 60 * 60 * 24));
      console.log('   ✅ Dias restantes:', daysRemaining);
      checks.push({ name: 'days_remaining', status: 'OK', value: daysRemaining });
    } else if (now > periodEnd) {
      console.log('   ⚠️  Período expirado');
      checks.push({ name: 'plan_limits_period', status: 'WARN' });
    } else {
      console.log('   ⚠️  Período ainda não começou');
      checks.push({ name: 'plan_limits_period', status: 'WARN' });
    }
  }
  
  // 4. Verificar consistência entre subscription e plan_limits
  if (subscription && planLimits) {
    console.log('\n4️⃣ Verificando consistência entre subscription e plan_limits...');
    
    const subStart = new Date(subscription.current_period_start).getTime();
    const subEnd = new Date(subscription.current_period_end).getTime();
    const limitStart = new Date(planLimits.current_period_start).getTime();
    const limitEnd = new Date(planLimits.current_period_end).getTime();
    
    const startDiff = Math.abs(subStart - limitStart) / (1000 * 60 * 60 * 24);
    const endDiff = Math.abs(subEnd - limitEnd) / (1000 * 60 * 60 * 24);
    
    if (startDiff <= 1 && endDiff <= 1) {
      console.log('   ✅ Datas estão sincronizadas (diferença < 1 dia)');
      checks.push({ name: 'date_sync', status: 'OK' });
    } else {
      console.log('   ⚠️  Datas desalinhadas:');
      console.log('   - Diferença no início:', startDiff.toFixed(1), 'dias');
      console.log('   - Diferença no fim:', endDiff.toFixed(1), 'dias');
      checks.push({ name: 'date_sync', status: 'WARN' });
    }
  }
  
  // 5. Verificar eventos de webhook recentes
  console.log('\n5️⃣ Verificando eventos de webhook recentes...');
  
  try {
    const { data: webhookEvents } = await supabase
      .from('webhook_events')
      .select('event_type, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (webhookEvents && webhookEvents.length > 0) {
      console.log('   ✅ Últimos eventos de webhook:');
      webhookEvents.forEach((event, index) => {
        console.log(`   ${index + 1}. ${event.event_type} (${event.created_at})`);
      });
      checks.push({ name: 'webhook_events', status: 'OK' });
    } else {
      console.log('   ⚠️  Nenhum evento de webhook encontrado');
      checks.push({ name: 'webhook_events', status: 'WARN' });
    }
  } catch (err) {
    console.log('   ⚠️  Não foi possível verificar eventos de webhook');
    checks.push({ name: 'webhook_events', status: 'WARN' });
  }
  
  // RESUMO
  console.log('\n' + '='.repeat(70));
  console.log('📊 RESUMO DA VALIDAÇÃO');
  console.log('='.repeat(70));
  
  const okCount = checks.filter(c => c.status === 'OK').length;
  const warnCount = checks.filter(c => c.status === 'WARN').length;
  const failCount = checks.filter(c => c.status === 'FAIL').length;
  
  console.log(`\n✅ OK: ${okCount}`);
  console.log(`⚠️  WARN: ${warnCount}`);
  console.log(`❌ FAIL: ${failCount}`);
  
  console.log('\nDetalhes:');
  checks.forEach(check => {
    const icon = check.status === 'OK' ? '✅' : check.status === 'WARN' ? '⚠️' : '❌';
    const value = check.value ? ` (${check.value})` : '';
    console.log(`${icon} ${check.name}${value}`);
  });
  
  // DIAGNÓSTICO
  console.log('\n' + '='.repeat(70));
  console.log('🔍 DIAGNÓSTICO');
  console.log('='.repeat(70));
  
  if (failCount === 0 && warnCount === 0) {
    console.log('\n🎉 TUDO FUNCIONANDO PERFEITAMENTE!');
    console.log('O webhook está renovando o ciclo corretamente.');
  } else if (failCount === 0) {
    console.log('\n✅ SISTEMA FUNCIONANDO');
    console.log('Há alguns avisos, mas nada crítico.');
    if (warnCount > 0) {
      console.log('\nAvisos encontrados:');
      checks.filter(c => c.status === 'WARN').forEach(check => {
        console.log(`- ${check.name}`);
      });
    }
  } else {
    console.log('\n⚠️  PROBLEMAS ENCONTRADOS');
    console.log('O webhook pode não estar funcionando corretamente.');
    console.log('\nProblemas críticos:');
    checks.filter(c => c.status === 'FAIL').forEach(check => {
      console.log(`- ${check.name}`);
    });
  }
  
  // PRÓXIMOS PASSOS
  console.log('\n' + '='.repeat(70));
  console.log('📋 PRÓXIMOS PASSOS');
  console.log('='.repeat(70));
  
  if (failCount > 0 || warnCount > 0) {
    console.log('\n1. Verificar logs do webhook no Supabase:');
    console.log('   supabase functions logs stripe-webhook-enhanced --tail');
    
    console.log('\n2. Simular evento de pagamento no Stripe:');
    console.log('   https://dashboard.stripe.com/test/webhooks');
    console.log('   Enviar evento: invoice.payment_succeeded');
    
    console.log('\n3. Executar este script novamente para validar:');
    console.log('   node test-webhook-fix.js');
  } else {
    console.log('\n✅ Nenhuma ação necessária!');
    console.log('O sistema está funcionando corretamente.');
  }
  
  console.log('\n' + '='.repeat(70));
}

testWebhookFix().catch(console.error);
