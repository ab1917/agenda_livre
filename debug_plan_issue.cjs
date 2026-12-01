/**
 * Script de diagnóstico para verificar o problema de exibição do plano
 * para o usuário safetybr79
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

// Email do usuário com problema
const USER_EMAIL = 'safetybr79@gmail.com';
const USER_ID = '4b5b8b5e-8b5e-4b5e-8b5e-8b5e8b5e8b5e'; // Vamos descobrir o ID real

async function diagnosePlanIssue() {
  console.log('🔍 Iniciando diagnóstico do problema de plano...');
  console.log(`📧 Usuário: ${USER_EMAIL}`);
  console.log('=' .repeat(60));

  try {
    // 1. Primeiro, vamos buscar todos os profissionais para encontrar o usuário
    console.log('\n1️⃣ Buscando todos os profissionais para encontrar o usuário...');
    const { data: allProfessionals, error: allProfessionalsError } = await supabase
      .from('professionals')
      .select('user_id, name, plan, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (allProfessionalsError) {
      console.error('❌ Erro ao buscar profissionais:', allProfessionalsError);
      return;
    }

    console.log(`📊 Total de profissionais encontrados: ${allProfessionals?.length || 0}`);
    
    // Listar todos os profissionais para encontrar o correto
    console.log('\n📋 Lista completa de profissionais:');
    allProfessionals?.forEach((prof, index) => {
      console.log(`   ${index + 1}. Nome: ${prof.name}, Plano: ${prof.plan}, User ID: ${prof.user_id}`);
    });
    
    // Vamos procurar por um profissional que contenha 'safetybr' no nome ou similar
    const targetProfessional = allProfessionals?.find(prof => 
      prof.name?.toLowerCase().includes('safetybr') || 
      prof.name?.toLowerCase().includes('safety') ||
      prof.name?.toLowerCase().includes('79')
    );

    if (!targetProfessional) {
      console.log('\n⚠️ Usuário safetybr79 não encontrado pelos critérios de busca.');
      console.log('\n🔍 Vamos buscar na tabela subscriptions por email...');
      
      // Buscar na tabela subscriptions que pode ter referência ao email
      const { data: allSubscriptions, error: subscriptionsError } = await supabase
        .from('subscriptions')
        .select('user_id, stripe_customer_id, status, created_at')
        .order('created_at', { ascending: false });
        
      if (!subscriptionsError && allSubscriptions) {
        console.log(`📊 Total de assinaturas encontradas: ${allSubscriptions.length}`);
        allSubscriptions.slice(0, 10).forEach((sub, index) => {
          console.log(`   ${index + 1}. User ID: ${sub.user_id}, Status: ${sub.status}, Customer: ${sub.stripe_customer_id}`);
        });
      }
      
      return;
    }

    const userId = targetProfessional.user_id;
    console.log('✅ Usuário encontrado:');
    console.log(`   User ID: ${userId}`);
    console.log(`   Nome: ${targetProfessional.name}`);
    console.log(`   Plano na tabela professionals: ${targetProfessional.plan || 'Não definido'}`);
    console.log(`   Criado em: ${targetProfessional.created_at}`);

    // 2. Verificar todos os registros na tabela professionals para este usuário
    console.log('\n2️⃣ Verificando todos os registros na tabela professionals...');
    const { data: allProfessionalData, error: allProfessionalError } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', userId);

    if (allProfessionalError) {
      console.error('❌ Erro ao buscar profissional:', allProfessionalError);
    } else if (allProfessionalData && allProfessionalData.length > 0) {
      console.log('✅ Dados do profissional encontrados:');
      allProfessionalData.forEach((prof, index) => {
        console.log(`   Registro ${index + 1}:`);
        console.log(`     ID: ${prof.id}`);
        console.log(`     Nome: ${prof.name}`);
        console.log(`     Plano: ${prof.plan || 'Não definido'}`);
        console.log(`     Criado em: ${prof.created_at}`);
        console.log(`     Atualizado em: ${prof.updated_at}`);
      });
    } else {
      console.log('⚠️ Nenhum registro encontrado na tabela professionals');
    }

    // 3. Verificar tabela subscriptions
    console.log('\n3️⃣ Verificando tabela subscriptions...');
    const { data: subscriptionData, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select(`
        id,
        plan_id,
        stripe_subscription_id,
        stripe_customer_id,
        status,
        current_period_end,
        cancel_at_period_end,
        created_at,
        updated_at,
        plans(id, code, name, price)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (subscriptionError) {
      console.error('❌ Erro ao buscar assinaturas:', subscriptionError);
    } else if (subscriptionData && subscriptionData.length > 0) {
      console.log('✅ Assinaturas encontradas:');
      subscriptionData.forEach((sub, index) => {
        console.log(`   Assinatura ${index + 1}:`);
        console.log(`     ID: ${sub.id}`);
        console.log(`     Plan ID: ${sub.plan_id}`);
        console.log(`     Status: ${sub.status}`);
        console.log(`     Stripe Subscription ID: ${sub.stripe_subscription_id}`);
        console.log(`     Stripe Customer ID: ${sub.stripe_customer_id}`);
        console.log(`     Período atual termina: ${sub.current_period_end}`);
        console.log(`     Cancelar no final do período: ${sub.cancel_at_period_end}`);
        console.log(`     Criado em: ${sub.created_at}`);
        console.log(`     Atualizado em: ${sub.updated_at}`);
        if (sub.plans) {
          console.log(`     Plano:`);
          console.log(`       Código: ${sub.plans.code}`);
          console.log(`       Nome: ${sub.plans.name}`);
          console.log(`       Preço: R$ ${sub.plans.price}`);
        }
        console.log('');
      });
    } else {
      console.log('⚠️ Nenhuma assinatura encontrada');
    }

    // 4. Verificar função RPC get_user_plan_limits
    console.log('\n4️⃣ Testando função RPC get_user_plan_limits...');
    const { data: planLimitsData, error: planLimitsError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: userId });

    if (planLimitsError) {
      console.error('❌ Erro ao chamar get_user_plan_limits:', planLimitsError);
    } else if (planLimitsData) {
      console.log('✅ Limites do plano retornados:');
      console.log(`   Plano: ${planLimitsData.plan_name} (${planLimitsData.plan_code})`);
      console.log(`   Limite de agendamentos: ${planLimitsData.appointments_limit}`);
      console.log(`   Agendamentos usados: ${planLimitsData.appointments_used}`);
      console.log(`   Agendamentos restantes: ${planLimitsData.appointments_remaining || 'Não calculado'}`);
      console.log(`   Limite de WhatsApp: ${planLimitsData.whatsapp_messages_limit}`);
      console.log(`   WhatsApp usados: ${planLimitsData.whatsapp_messages_used}`);
      console.log(`   WhatsApp restantes: ${planLimitsData.whatsapp_messages_remaining || 'Não calculado'}`);
      console.log(`   Período atual termina: ${planLimitsData.current_period_end}`);
      console.log(`   Dias restantes: ${planLimitsData.days_remaining || 'Não calculado'}`);
    } else {
      console.log('⚠️ Função RPC não retornou dados');
    }

    // 5. Verificar tabela plan_limits diretamente
    console.log('\n5️⃣ Verificando tabela plan_limits...');
    const { data: planLimitsTableData, error: planLimitsTableError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (planLimitsTableError) {
      console.error('❌ Erro ao buscar plan_limits:', planLimitsTableError);
    } else if (planLimitsTableData && planLimitsTableData.length > 0) {
      console.log('✅ Registros na tabela plan_limits:');
      planLimitsTableData.forEach((limit, index) => {
        console.log(`   Registro ${index + 1}:`);
        console.log(`     ID: ${limit.id}`);
        console.log(`     Plan ID: ${limit.plan_id}`);
        console.log(`     Limite de agendamentos: ${limit.appointments_limit}`);
        console.log(`     Agendamentos usados: ${limit.appointments_used}`);
        console.log(`     Limite de WhatsApp: ${limit.whatsapp_messages_limit}`);
        console.log(`     WhatsApp usados: ${limit.whatsapp_messages_used}`);
        console.log(`     Período atual termina: ${limit.current_period_end}`);
        console.log(`     Criado em: ${limit.created_at}`);
        console.log(`     Atualizado em: ${limit.updated_at}`);
        console.log('');
      });
    } else {
      console.log('⚠️ Nenhum registro encontrado na tabela plan_limits');
    }

    // 6. Verificar tabela plans
    console.log('\n6️⃣ Verificando planos disponíveis...');
    const { data: plansData, error: plansError } = await supabase
      .from('plans')
      .select('*')
      .order('price', { ascending: true });

    if (plansError) {
      console.error('❌ Erro ao buscar planos:', plansError);
    } else if (plansData && plansData.length > 0) {
      console.log('✅ Planos disponíveis:');
      plansData.forEach((plan, index) => {
        console.log(`   ${index + 1}. ${plan.name} (${plan.code})`);
        console.log(`      ID: ${plan.id}`);
        console.log(`      Preço: R$ ${plan.price}`);
        console.log(`      Ativo: ${plan.active}`);
        console.log('');
      });
    } else {
      console.log('⚠️ Nenhum plano encontrado');
    }

    console.log('\n' + '='.repeat(60));
    console.log('🏁 Diagnóstico concluído!');
    
    // Resumo do diagnóstico
    console.log('\n📋 RESUMO DO DIAGNÓSTICO:');
    console.log(`   • Usuário encontrado: ${userId ? '✅' : '❌'}`);
    console.log(`   • Registro em professionals: ${allProfessionalData && allProfessionalData.length > 0 ? '✅' : '❌'}`);
    console.log(`   • Assinatura ativa: ${subscriptionData && subscriptionData.some(s => s.status === 'active') ? '✅' : '❌'}`);
    console.log(`   • Função RPC funcionando: ${planLimitsData ? '✅' : '❌'}`);
    console.log(`   • Registros em plan_limits: ${planLimitsTableData && planLimitsTableData.length > 0 ? '✅' : '❌'}`);

    if (subscriptionData && subscriptionData.length > 0) {
      const activeSubscription = subscriptionData.find(s => s.status === 'active');
      if (activeSubscription && activeSubscription.plans) {
        console.log(`\n🎯 PLANO ESPERADO: ${activeSubscription.plans.name} (${activeSubscription.plans.code})`);
        
        if (planLimitsData) {
          console.log(`🎯 PLANO EXIBIDO: ${planLimitsData.plan_name} (${planLimitsData.plan_code})`);
          
          if (activeSubscription.plans.code !== planLimitsData.plan_code) {
            console.log('\n⚠️ PROBLEMA IDENTIFICADO: Divergência entre plano da assinatura e plano exibido!');
            console.log('   Possíveis causas:');
            console.log('   1. Tabela plan_limits não foi atualizada após o upgrade');
            console.log('   2. Função RPC get_user_plan_limits não está sincronizada');
            console.log('   3. Problema na lógica de atualização de planos');
          } else {
            console.log('\n✅ Planos estão sincronizados!');
          }
        }
      }
    }

  } catch (error) {
    console.error('❌ Erro durante o diagnóstico:', error);
  }
}

// Executar diagnóstico
diagnosePlanIssue().then(() => {
  console.log('\n🔚 Script finalizado.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});