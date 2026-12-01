// Script para verificar e corrigir contadores do ciclo atual para safetybr79
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixCycleCounters() {
  console.log('🔍 Buscando usuário safetybr79...');

  // Buscar profissional
  const { data: prof, error: profErr } = await supabase
    .from('professionals')
    .select('id, user_id, name, slug')
    .ilike('slug', '%safetybr79%')
    .single();

  if (profErr || !prof) {
    console.error('Profissional não encontrado:', profErr);
    return;
  }

  console.log('✅ Profissional:', prof.name, prof.slug, 'user_id:', prof.user_id);

  // Buscar plan_limits atual
  const { data: limits, error: limitsErr } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', prof.user_id)
    .order('created_at', { ascending: false })
    .limit(3);

  if (limitsErr) {
    console.error('Erro ao buscar plan_limits:', limitsErr);
    return;
  }

  console.log('\n📊 Plan limits encontrados:');
  limits.forEach((l, i) => {
    console.log(`\n[${i}] ID: ${l.id}`);
    console.log(`  Período: ${l.current_period_start} → ${l.current_period_end}`);
    console.log(`  Agendamentos: ${l.appointments_used}/${l.appointments_limit}`);
    console.log(`  WhatsApp: ${l.whatsapp_messages_used}/${l.whatsapp_messages_limit}`);
    console.log(`  Serviços: ${l.services_limit}`);
    console.log(`  Clientes: ${l.clients_limit}`);
  });

  // Buscar último pagamento
  const { data: payment } = await supabase
    .from('stripe_payments')
    .select('*')
    .eq('user_id', prof.user_id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (payment) {
    console.log('\n💳 Último pagamento:', payment.payment_date, 'R$', payment.amount / 100);
  }

  // Verificar ciclo atual
  const current = limits[0];
  const now = new Date();
  const cycleStart = new Date(current.current_period_start);
  const cycleEnd = new Date(current.current_period_end);
  const isActive = now >= cycleStart && now <= cycleEnd;

  console.log('\n📅 Ciclo atual:');
  console.log('  Ativo:', isActive);
  console.log('  Início:', cycleStart.toLocaleDateString('pt-BR'));
  console.log('  Fim:', cycleEnd.toLocaleDateString('pt-BR'));
  console.log('  appointments_used:', current.appointments_used);

  // Contar agendamentos reais no ciclo atual
  const { count: realCount } = await supabase
    .from('appointments')
    .select('*', { count: 'exact', head: true })
    .eq('professional_id', prof.id)
    .gte('created_at', current.current_period_start)
    .lte('created_at', current.current_period_end);

  console.log('\n📋 Agendamentos reais no ciclo:', realCount);
  console.log('  appointments_used no banco:', current.appointments_used);

  if (current.appointments_used !== realCount) {
    console.log('\n⚠️  DIVERGÊNCIA DETECTADA! Corrigindo...');
    
    const { error: updateErr } = await supabase
      .from('plan_limits')
      .update({ appointments_used: realCount })
      .eq('id', current.id);

    if (updateErr) {
      console.error('❌ Erro ao corrigir:', updateErr);
    } else {
      console.log(`✅ appointments_used corrigido: ${current.appointments_used} → ${realCount}`);
    }
  } else {
    console.log('\n✅ Contadores corretos, nenhuma correção necessária.');
  }
}

fixCycleCounters().catch(console.error);
