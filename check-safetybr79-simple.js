// Script simplificado para verificar SafetyBr79

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function checkUser() {
  console.log('🔍 VERIFICANDO SafetyBr79\n');
  
  const userEmail = 'comercial@safetybr79.com.br';
  
  try {
    // 1. Buscar usuário
    const { data: authUser } = await supabase.auth.admin.listUsers();
    const user = authUser.users.find(u => u.email === userEmail);
    
    if (!user) {
      console.log('❌ Usuário não encontrado');
      return;
    }
    
    console.log(`✅ Usuário: ${user.email}`);
    console.log(`   ID: ${user.id}\n`);
    
    // 2. Buscar profissional
    const { data: prof } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    console.log(`👤 Profissional: ${prof.name}`);
    console.log(`   ID: ${prof.id}`);
    console.log(`   Plano: ${prof.plan || 'FREE'}`);
    console.log(`   Stripe Customer: ${prof.stripe_customer_id || 'N/A'}`);
    console.log(`   Stripe Subscription: ${prof.stripe_subscription_id || 'N/A'}\n`);
    
    // 3. Buscar stripe_payments
    const { data: payments } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    console.log(`💰 Pagamentos (stripe_payments): ${payments?.length || 0}`);
    if (payments && payments.length > 0) {
      for (const p of payments) {
        console.log(`   • ${p.status} - ${p.plan_type} - R$ ${(p.amount/100).toFixed(2)}`);
        console.log(`     ${new Date(p.created_at).toLocaleString('pt-BR')}`);
      }
    }
    console.log('');
    
    // 4. Buscar plan_limits
    const { data: limits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', user.id)
      .order('cycle_start_date', { ascending: false })
      .limit(1);
    
    console.log(`📊 Limites do plano: ${limits?.length || 0}`);
    if (limits && limits.length > 0) {
      const l = limits[0];
      console.log(`   Ciclo: ${new Date(l.cycle_start_date).toLocaleDateString('pt-BR')} - ${new Date(l.cycle_end_date).toLocaleDateString('pt-BR')}`);
      console.log(`   Agendamentos: ${l.appointments_used}/${l.appointments_limit}`);
      console.log(`   Serviços: ${l.services_used}/${l.services_limit}`);
      console.log(`   WhatsApp: ${l.whatsapp_sent}/${l.whatsapp_limit}`);
    }
    console.log('');
    
    // 5. DIAGNÓSTICO
    console.log(`🎯 DIAGNÓSTICO:\n`);
    
    if (prof.plan === 'start') {
      console.log(`✅ Plano está correto: START`);
    } else {
      console.log(`❌ Plano incorreto: ${prof.plan || 'FREE'} (deveria ser START)`);
    }
    
    if (!prof.stripe_customer_id) {
      console.log(`⚠️ Falta Stripe Customer ID`);
    }
    
    if (!prof.stripe_subscription_id) {
      console.log(`⚠️ Falta Stripe Subscription ID`);
    }
    
    if (!payments || payments.length === 0) {
      console.log(`⚠️ Nenhum pagamento registrado em stripe_payments`);
    }
    
    if (!limits || limits.length === 0) {
      console.log(`⚠️ Nenhum ciclo em plan_limits`);
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

checkUser()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Erro:', error);
    process.exit(1);
  });
