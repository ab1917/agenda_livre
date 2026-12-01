// Script para corrigir assinatura do SafetyBr79

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function fixSubscription() {
  console.log('🔧 CORRIGINDO ASSINATURA - SafetyBr79\n');
  console.log('=' .repeat(70));
  
  const userEmail = 'comercial@safetybr79.com.br';
  
  try {
    // 1. Buscar usuário
    const { data: authUser } = await supabase.auth.admin.listUsers();
    const user = authUser.users.find(u => u.email === userEmail);
    
    if (!user) {
      console.log('❌ Usuário não encontrado');
      return;
    }
    
    console.log(`✅ Usuário encontrado: ${user.id}\n`);
    
    // 2. Buscar profissional
    const { data: prof } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    console.log(`👤 Profissional: ${prof.name}`);
    console.log(`   Plano atual: ${prof.plan}\n`);
    
    // 3. Buscar pagamento
    const { data: payment } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (!payment) {
      console.log('❌ Nenhum pagamento encontrado');
      return;
    }
    
    console.log(`💰 Pagamento encontrado:`);
    console.log(`   ID: ${payment.id}`);
    console.log(`   Status: ${payment.status}`);
    console.log(`   Stripe Payment Intent: ${payment.stripe_payment_intent_id || 'N/A'}`);
    console.log(`   Stripe Customer: ${payment.stripe_customer_id || 'N/A'}`);
    console.log(`   Stripe Subscription: ${payment.stripe_subscription_id || 'N/A'}`);
    console.log(`   Data: ${new Date(payment.created_at).toLocaleString('pt-BR')}\n`);
    
    // 4. Atualizar profissional com IDs do Stripe (se disponíveis)
    if (payment.stripe_customer_id || payment.stripe_subscription_id) {
      console.log(`📝 Atualizando IDs do Stripe no profissional...`);
      
      const updates = {};
      if (payment.stripe_customer_id) updates.stripe_customer_id = payment.stripe_customer_id;
      if (payment.stripe_subscription_id) updates.stripe_subscription_id = payment.stripe_subscription_id;
      
      const { error: updateError } = await supabase
        .from('professionals')
        .update(updates)
        .eq('id', prof.id);
      
      if (updateError) {
        console.log(`❌ Erro ao atualizar profissional: ${updateError.message}`);
      } else {
        console.log(`✅ IDs do Stripe atualizados no profissional\n`);
      }
    }
    
    // 5. Verificar se já existe ciclo
    const { data: existingLimit } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', user.id)
      .order('cycle_start_date', { ascending: false })
      .limit(1)
      .single();
    
    if (existingLimit) {
      console.log(`⚠️ Já existe um ciclo em plan_limits:`);
      console.log(`   Ciclo: ${new Date(existingLimit.current_period_start).toLocaleDateString('pt-BR')} - ${new Date(existingLimit.current_period_end).toLocaleDateString('pt-BR')}`);
      console.log(`   Agendamentos: ${existingLimit.appointments_used}/${existingLimit.appointments_limit}\n`);
      return;
    }
    
    // 6. Criar novo ciclo em plan_limits
    console.log(`📊 Criando novo ciclo em plan_limits...`);
    
    const now = new Date();
    const cycleStart = new Date(payment.created_at); // Início do ciclo = data do pagamento
    const cycleEnd = new Date(cycleStart);
    cycleEnd.setDate(cycleEnd.getDate() + 30); // 30 dias
    
    // Buscar plan_id do plano START
    const { data: planData } = await supabase
      .from('plans')
      .select('id')
      .eq('name', 'Start')
      .single();
    
    if (!planData) {
      console.log('❌ Plano START não encontrado na tabela plans');
      return;
    }
    
    // Limites do plano START
    const newLimit = {
      plan_id: planData.id,
      user_id: user.id,
      current_period_start: cycleStart.toISOString(),
      current_period_end: cycleEnd.toISOString(),
      appointments_limit: 100,
      appointments_used: 0,
      services_limit: 10,
      services_used: 0,
      whatsapp_messages_limit: 500,
      whatsapp_messages_used: 0,
      clients_limit: 1000,
      payments_limit: 0,
      payments_used: 0,
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    };
    
    const { data: createdLimit, error: limitError } = await supabase
      .from('plan_limits')
      .insert([newLimit])
      .select()
      .single();
    
    if (limitError) {
      console.log(`❌ Erro ao criar ciclo: ${limitError.message}`);
      return;
    }
    
    console.log(`✅ Ciclo criado com sucesso!`);
    console.log(`   Início: ${new Date(createdLimit.current_period_start).toLocaleDateString('pt-BR')}`);
    console.log(`   Fim: ${new Date(createdLimit.current_period_end).toLocaleDateString('pt-BR')}`);
    console.log(`   Limites:`);
    console.log(`     • Agendamentos: 0/${createdLimit.appointments_limit}`);
    console.log(`     • Serviços: 0/${createdLimit.services_limit}`);
    console.log(`     • WhatsApp: 0/${createdLimit.whatsapp_messages_limit}`);
    console.log(`     • Clientes: 0/${createdLimit.clients_limit}\n`);
    
    // 7. Resumo final
    console.log(`\n${'='.repeat(70)}`);
    console.log(`\n✅ CORREÇÃO CONCLUÍDA!\n`);
    console.log(`Resumo:`);
    console.log(`  • Plano: START ✅`);
    console.log(`  • Ciclo criado: ${new Date(createdLimit.current_period_start).toLocaleDateString('pt-BR')} - ${new Date(createdLimit.current_period_end).toLocaleDateString('pt-BR')} ✅`);
    console.log(`  • Limites configurados: ✅`);
    
    if (payment.stripe_customer_id) {
      console.log(`  • Stripe Customer ID: ✅`);
    } else {
      console.log(`  • Stripe Customer ID: ⚠️ Não disponível no pagamento`);
    }
    
    if (payment.stripe_subscription_id) {
      console.log(`  • Stripe Subscription ID: ✅`);
    } else {
      console.log(`  • Stripe Subscription ID: ⚠️ Não disponível no pagamento`);
    }
    
  } catch (error) {
    console.error('\n❌ Erro:', error.message);
    console.error('\nDetalhes:', error);
  }
}

fixSubscription()
  .then(() => {
    console.log('\n✅ Script concluído!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro:', error);
    process.exit(1);
  });
