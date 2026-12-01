/**
 * Monitor de webhook - rode após fazer o pagamento de teste
 * node monitor-webhook-test.js <user_id>
 * 
 * Se não passar user_id, monitora todos os eventos recentes
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv/config');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const targetUserId = process.argv[2] || null;

async function checkState(userId) {
  const [sub, prof, limits, events] = await Promise.all([
    supabase.from('subscriptions')
      .select('plan_id, status, stripe_customer_id, stripe_subscription_id, current_period_start, current_period_end, plans(code, name)')
      .eq('user_id', userId).single(),

    supabase.from('professionals')
      .select('plan, plan_expires_at')
      .eq('user_id', userId).single(),

    supabase.from('plan_limits')
      .select('plan_id, appointments_limit, appointments_used, whatsapp_messages_limit, current_period_start, current_period_end, plans(code)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1).single(),

    supabase.from('webhook_events')
      .select('event_id, event_type, created_at')
      .order('created_at', { ascending: false })
      .limit(5)
  ]);

  console.clear();
  console.log('='.repeat(60));
  console.log('MONITOR WEBHOOK - ' + new Date().toLocaleTimeString('pt-BR'));
  console.log('='.repeat(60));
  console.log('\n📋 SUBSCRIPTION:');
  if (sub.data) {
    console.log('  Plano:', sub.data.plans?.code, '|', sub.data.plans?.name);
    console.log('  Status:', sub.data.status);
    console.log('  Customer ID:', sub.data.stripe_customer_id || 'N/A');
    console.log('  Subscription ID:', sub.data.stripe_subscription_id || 'N/A');
    const ps = sub.data.current_period_start;
    const pe = sub.data.current_period_end;
    console.log('  Período:', ps ? ps.split('T')[0] : 'N/A', '→', pe ? pe.split('T')[0] : 'N/A');
  } else {
    console.log('  Não encontrada');
  }

  console.log('\n👤 PROFESSIONAL:');
  if (prof.data) {
    console.log('  Plan:', prof.data.plan);
    console.log('  Expires:', prof.data.plan_expires_at ? prof.data.plan_expires_at.split('T')[0] : 'N/A');
  }

  console.log('\n📊 PLAN LIMITS:');
  if (limits.data) {
    console.log('  Plano:', limits.data.plans?.code);
    console.log('  Agendamentos:', limits.data.appointments_used, '/', limits.data.appointments_limit);
    console.log('  WhatsApp:', limits.data.whatsapp_messages_limit, 'msgs/mês');
    const ps = limits.data.current_period_start;
    const pe = limits.data.current_period_end;
    console.log('  Período:', ps ? ps.split('T')[0] : 'N/A', '→', pe ? pe.split('T')[0] : 'N/A');
  } else {
    console.log('  Não encontrado');
  }

  console.log('\n🔔 ÚLTIMOS EVENTOS WEBHOOK:');
  if (events.data?.length) {
    events.data.forEach(e => {
      const time = new Date(e.created_at).toLocaleTimeString('pt-BR');
      console.log(' ', time, '|', e.event_type, '|', e.event_id?.substring(0, 30));
    });
  } else {
    console.log('  Nenhum evento registrado');
  }

  console.log('\n[Atualiza a cada 5s — Ctrl+C para parar]');
}

async function findRecentUser() {
  // Buscar usuário com evento de webhook recente
  const { data } = await supabase
    .from('webhook_events')
    .select('event_id, event_type, event_data, created_at')
    .ilike('event_type', 'checkout%')
    .order('created_at', { ascending: false })
    .limit(3);

  if (data?.length) {
    console.log('Eventos de checkout recentes:');
    data.forEach(e => {
      const userId = e.event_data?.object?.client_reference_id;
      console.log(' ', new Date(e.created_at).toLocaleString('pt-BR'), '|', e.event_type, '| user:', userId || 'N/A');
    });
    return data[0]?.event_data?.object?.client_reference_id;
  }
  return null;
}

async function main() {
  let userId = targetUserId;

  if (!userId) {
    console.log('Buscando usuário com checkout recente...\n');
    userId = await findRecentUser();
    if (!userId) {
      console.log('Nenhum checkout recente encontrado. Passe o user_id como argumento:');
      console.log('  node monitor-webhook-test.js <user_id>');
      console.log('\nMonitorando eventos gerais...\n');
      
      // Só mostrar eventos recentes
      const { data } = await supabase
        .from('webhook_events')
        .select('event_id, event_type, created_at')
        .order('created_at', { ascending: false })
        .limit(10);
      
      console.log('Últimos 10 eventos webhook:');
      data?.forEach(e => {
        console.log(' ', new Date(e.created_at).toLocaleString('pt-BR'), '|', e.event_type);
      });
      return;
    }
    console.log('Monitorando user_id:', userId, '\n');
  }

  // Monitorar em loop
  await checkState(userId);
  const interval = setInterval(() => checkState(userId), 5000);
  
  process.on('SIGINT', () => {
    clearInterval(interval);
    console.log('\n\nMonitoramento encerrado.');
    process.exit(0);
  });
}

main().catch(console.error);
