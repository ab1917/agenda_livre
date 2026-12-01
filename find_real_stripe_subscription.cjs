// Script para encontrar a assinatura real do Stripe para o usuário
const { createClient } = require('@supabase/supabase-js');
const Stripe = require('stripe');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const stripe = new Stripe(STRIPE_SECRET_KEY);

// ID do usuário que teve problema
const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function findRealStripeSubscription() {
  try {
    console.log('🔍 Procurando assinatura real do Stripe para o usuário...');
    console.log('=' .repeat(60));
    
    // 1. Buscar dados do usuário no auth
    console.log('\n1. 👤 Buscando dados do usuário...');
    
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(USER_ID);
    
    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError.message);
      return;
    }
    
    console.log('✅ Usuário encontrado:');
    console.log(`   ID: ${userData.user.id}`);
    console.log(`   Email: ${userData.user.email}`);
    console.log(`   Metadata:`, userData.user.raw_user_meta_data);
    
    // 2. Buscar customers no Stripe pelo email
    console.log('\n2. 🔍 Buscando customers no Stripe pelo email...');
    
    try {
      const customers = await stripe.customers.list({
        email: userData.user.email,
        limit: 10
      });
      
      console.log(`✅ Encontrados ${customers.data.length} customers:`);
      
      for (const customer of customers.data) {
        console.log(`\n   Customer ID: ${customer.id}`);
        console.log(`   Email: ${customer.email}`);
        console.log(`   Nome: ${customer.name || 'N/A'}`);
        console.log(`   Criado em: ${new Date(customer.created * 1000).toISOString()}`);
        console.log(`   Metadata:`, customer.metadata);
        
        // 3. Buscar assinaturas para cada customer
        console.log('\n   📋 Buscando assinaturas para este customer...');
        
        try {
          const subscriptions = await stripe.subscriptions.list({
            customer: customer.id,
            limit: 10
          });
          
          console.log(`   ✅ Encontradas ${subscriptions.data.length} assinaturas:`);
          
          for (const subscription of subscriptions.data) {
            console.log(`     Subscription ID: ${subscription.id}`);
            console.log(`     Status: ${subscription.status}`);
            console.log(`     Price ID: ${subscription.items.data[0]?.price.id}`);
            
            // Verificar se as datas são válidas
            const startDate = subscription.current_period_start ? new Date(subscription.current_period_start * 1000) : null;
            const endDate = subscription.current_period_end ? new Date(subscription.current_period_end * 1000) : null;
            
            if (startDate && !isNaN(startDate.getTime()) && endDate && !isNaN(endDate.getTime())) {
              console.log(`     Período atual: ${startDate.toISOString()} até ${endDate.toISOString()}`);
            } else {
              console.log(`     Período atual: Datas inválidas (start: ${subscription.current_period_start}, end: ${subscription.current_period_end})`);
            }
            
            console.log(`     Cancelar no fim do período: ${subscription.cancel_at_period_end}`);
            
            // Mapear price_id para plan_code
            const priceId = subscription.items.data[0]?.price.id;
            let planCode = 'FREE';
            switch (priceId) {
              case process.env.STRIPE_START_PRICE_ID:
                planCode = 'START';
                break;
              case process.env.STRIPE_PRO_PRICE_ID:
                planCode = 'PRO';
                break;
              case process.env.STRIPE_SUPER_PLUS_PRICE_ID:
                planCode = 'SUPER_PLUS';
                break;
            }
            
            console.log(`     Plano mapeado: ${planCode}`);
            
            // 4. Se encontrou uma assinatura ativa, atualizar no banco
            if (subscription.status === 'active' || subscription.status === 'trialing') {
              console.log('\n   🔄 Assinatura ativa encontrada! Atualizando banco de dados...');
              
              // Buscar o plano no banco
              const { data: planData, error: planError } = await supabase
                .from('plans')
                .select('id')
                .eq('code', planCode)
                .single();
              
              if (planError || !planData) {
                console.error('   ❌ Erro ao buscar plano:', planError?.message);
                continue;
              }
              
              // Preparar datas válidas
              const startDate = subscription.current_period_start ? new Date(subscription.current_period_start * 1000) : null;
              const endDate = subscription.current_period_end ? new Date(subscription.current_period_end * 1000) : null;
              const canceledDate = subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null;
              
              // Verificar se as datas são válidas
              if (!startDate || isNaN(startDate.getTime()) || !endDate || isNaN(endDate.getTime())) {
                console.error('   ❌ Datas da assinatura são inválidas, pulando atualização');
                continue;
              }
              
              // Atualizar assinatura no banco
              const { error: updateError } = await supabase
                .from('subscriptions')
                .update({
                  plan_id: planData.id,
                  stripe_subscription_id: subscription.id,
                  stripe_customer_id: customer.id,
                  status: subscription.status,
                  current_period_start: startDate.toISOString(),
                  current_period_end: endDate.toISOString(),
                  cancel_at_period_end: subscription.cancel_at_period_end,
                  canceled_at: canceledDate ? canceledDate.toISOString() : null,
                  updated_at: new Date().toISOString()
                })
                .eq('user_id', USER_ID);
              
              if (updateError) {
                console.error('   ❌ Erro ao atualizar assinatura:', updateError.message);
              } else {
                console.log('   ✅ Assinatura atualizada com sucesso!');
                
                // Criar/atualizar limites do plano
                const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
                  p_user_id: USER_ID,
                  p_plan_id: planData.id
                });
                
                if (limitsError) {
                  console.error('   ❌ Erro ao atualizar limites:', limitsError.message);
                } else {
                  console.log('   ✅ Limites do plano atualizados!');
                }
                
                console.log(`\n   🎉 Correção concluída!`);
                console.log(`   Usuário: ${USER_ID}`);
                console.log(`   Customer ID: ${customer.id}`);
                console.log(`   Subscription ID: ${subscription.id}`);
                console.log(`   Plano: ${planCode}`);
                
                return; // Sair após encontrar e corrigir
              }
            }
          }
        } catch (subError) {
          console.error(`   ❌ Erro ao buscar assinaturas: ${subError.message}`);
        }
      }
      
      if (customers.data.length === 0) {
        console.log('⚠️ Nenhum customer encontrado com esse email no Stripe');
        
        // 5. Buscar por metadata ou client_reference_id
        console.log('\n3. 🔍 Buscando por eventos de checkout recentes...');
        
        try {
          const events = await stripe.events.list({
            type: 'checkout.session.completed',
            limit: 100
          });
          
          console.log(`✅ Encontrados ${events.data.length} eventos de checkout`);
          
          const userEvents = events.data.filter(event => {
            const session = event.data.object;
            return session.client_reference_id === USER_ID;
          });
          
          console.log(`✅ Encontrados ${userEvents.length} eventos para este usuário:`);
          
          for (const event of userEvents) {
            const session = event.data.object;
            console.log(`\n   Event ID: ${event.id}`);
            console.log(`   Session ID: ${session.id}`);
            console.log(`   Customer ID: ${session.customer}`);
            console.log(`   Subscription ID: ${session.subscription}`);
            const eventDate = event.created ? new Date(event.created * 1000) : null;
            if (eventDate && !isNaN(eventDate.getTime())) {
              console.log(`   Data: ${eventDate.toISOString()}`);
            } else {
              console.log(`   Data: Inválida (${event.created})`);
            }
            
            if (session.subscription) {
              console.log('\n   🔍 Verificando assinatura deste evento...');
              
              try {
                const subscription = await stripe.subscriptions.retrieve(session.subscription);
                console.log(`   Status: ${subscription.status}`);
                console.log(`   Price ID: ${subscription.items.data[0]?.price.id}`);
                
                if (subscription.status === 'active' || subscription.status === 'trialing') {
                  console.log('   🎯 Assinatura ativa encontrada via eventos!');
                  // Aqui você pode usar a mesma lógica de atualização acima
                }
              } catch (subError) {
                console.error(`   ❌ Erro ao verificar assinatura: ${subError.message}`);
              }
            }
          }
        } catch (eventsError) {
          console.error('❌ Erro ao buscar eventos:', eventsError.message);
        }
      }
      
    } catch (stripeError) {
      console.error('❌ Erro ao buscar no Stripe:', stripeError.message);
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🔍 Busca concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar busca
findRealStripeSubscription();

module.exports = { findRealStripeSubscription };