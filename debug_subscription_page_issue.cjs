const { createClient } = require('@supabase/supabase-js');
const { format, parseISO } = require('date-fns');
const { ptBR } = require('date-fns/locale');

// Configuração do Supabase
const supabaseUrl = 'https://ixqjqfkpvtqjqfkpvtqj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4cWpxZmtwdnRxanFma3B2dHFqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NTU2NzQsImV4cCI6MjA1MDEzMTY3NH0.Ej7Ej7Ej7Ej7Ej7Ej7Ej7Ej7Ej7Ej7Ej7Ej7Ej7E';
const supabase = createClient(supabaseUrl, supabaseKey);

// ID do usuário para debug (substitua pelo ID real)
const USER_ID = '123e4567-e89b-12d3-a456-426614174000'; // Substitua pelo ID real

async function debugSubscriptionPageIssue() {
  console.log('🔍 DEBUG: Problemas da Página de Assinatura');
  console.log('=' .repeat(60));
  console.log(`👤 Usuário ID: ${USER_ID}`);
  console.log('');

  try {
    // 1. Verificar dados de assinatura atual
    console.log('1. 📋 DADOS DE ASSINATURA ATUAL:');
    console.log('-' .repeat(40));
    
    const { data: subscriptionData, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select(`
        id,
        plan_id,
        stripe_subscription_id,
        stripe_customer_id,
        status,
        current_period_start,
        current_period_end,
        cancel_at_period_end,
        created_at,
        updated_at,
        plans(code, name, price)
      `)
      .eq('user_id', USER_ID)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);

    if (subscriptionError) {
      console.error('❌ Erro ao buscar assinatura:', subscriptionError);
    } else if (subscriptionData && subscriptionData.length > 0) {
      const sub = subscriptionData[0];
      console.log('✅ Assinatura encontrada:');
      console.log(`   ID: ${sub.id}`);
      console.log(`   Plano: ${sub.plans?.name || 'N/A'} (${sub.plan_id})`);
      console.log(`   Status: ${sub.status}`);
      console.log(`   Stripe ID: ${sub.stripe_subscription_id || 'N/A'}`);
      console.log(`   Período Início: ${sub.current_period_start}`);
      console.log(`   Período Fim: ${sub.current_period_end}`);
      console.log(`   Cancelar no fim: ${sub.cancel_at_period_end}`);
      
      // Verificar se as datas são válidas
      console.log('');
      console.log('🗓️ ANÁLISE DAS DATAS:');
      console.log('-' .repeat(20));
      
      if (sub.current_period_start) {
        const startDate = new Date(sub.current_period_start);
        console.log(`   Data de início: ${sub.current_period_start}`);
        console.log(`   Data parseada: ${startDate}`);
        console.log(`   É válida: ${!isNaN(startDate.getTime())}`);
        if (!isNaN(startDate.getTime())) {
          console.log(`   Formatada (PT-BR): ${format(startDate, "dd/MM/yyyy", { locale: ptBR })}`);
        }
      } else {
        console.log('   ⚠️ Data de início não definida');
      }
      
      if (sub.current_period_end) {
        const endDate = new Date(sub.current_period_end);
        console.log(`   Data de fim: ${sub.current_period_end}`);
        console.log(`   Data parseada: ${endDate}`);
        console.log(`   É válida: ${!isNaN(endDate.getTime())}`);
        if (!isNaN(endDate.getTime())) {
          console.log(`   Formatada (PT-BR): ${format(endDate, "dd/MM/yyyy", { locale: ptBR })}`);
        }
      } else {
        console.log('   ⚠️ Data de fim não definida');
      }
    } else {
      console.log('❌ Nenhuma assinatura ativa encontrada');
    }

    // 2. Verificar histórico de pagamentos
    console.log('');
    console.log('2. 💳 HISTÓRICO DE PAGAMENTOS:');
    console.log('-' .repeat(40));
    
    const { data: paymentsData, error: paymentsError } = await supabase
      .from('payments')
      .select(`
        id,
        amount,
        currency,
        status,
        stripe_payment_intent_id,
        subscription_id,
        created_at,
        updated_at
      `)
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false });

    if (paymentsError) {
      console.error('❌ Erro ao buscar pagamentos:', paymentsError);
    } else if (paymentsData && paymentsData.length > 0) {
      console.log(`✅ ${paymentsData.length} pagamento(s) encontrado(s):`);
      paymentsData.forEach((payment, index) => {
        console.log(`\n   📄 Pagamento ${index + 1}:`);
        console.log(`      ID: ${payment.id}`);
        console.log(`      Valor: ${payment.amount} ${payment.currency}`);
        console.log(`      Status: ${payment.status}`);
        console.log(`      Stripe ID: ${payment.stripe_payment_intent_id || 'N/A'}`);
        console.log(`      Assinatura ID: ${payment.subscription_id || 'N/A'}`);
        console.log(`      Data: ${payment.created_at}`);
      });
    } else {
      console.log('❌ Nenhum pagamento encontrado');
    }

    // 3. Verificar dados do usuário
    console.log('');
    console.log('3. 👤 DADOS DO USUÁRIO:');
    console.log('-' .repeat(40));
    
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', USER_ID)
      .single();

    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
    } else if (userData) {
      console.log('✅ Usuário encontrado:');
      console.log(`   ID: ${userData.id}`);
      console.log(`   Nome: ${userData.full_name || 'N/A'}`);
      console.log(`   Email: ${userData.email || 'N/A'}`);
      console.log(`   Stripe Customer ID: ${userData.stripe_customer_id || 'N/A'}`);
    } else {
      console.log('❌ Usuário não encontrado');
    }

    // 4. Verificar todas as assinaturas (incluindo inativas)
    console.log('');
    console.log('4. 📊 TODAS AS ASSINATURAS:');
    console.log('-' .repeat(40));
    
    const { data: allSubscriptions, error: allSubsError } = await supabase
      .from('subscriptions')
      .select(`
        id,
        plan_id,
        status,
        current_period_start,
        current_period_end,
        cancel_at_period_end,
        created_at,
        plans(code, name, price)
      `)
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false });

    if (allSubsError) {
      console.error('❌ Erro ao buscar todas as assinaturas:', allSubsError);
    } else if (allSubscriptions && allSubscriptions.length > 0) {
      console.log(`✅ ${allSubscriptions.length} assinatura(s) total encontrada(s):`);
      allSubscriptions.forEach((sub, index) => {
        console.log(`\n   📄 Assinatura ${index + 1}:`);
        console.log(`      ID: ${sub.id}`);
        console.log(`      Plano: ${sub.plans?.name || 'N/A'} (${sub.plan_id})`);
        console.log(`      Status: ${sub.status}`);
        console.log(`      Período: ${sub.current_period_start} até ${sub.current_period_end}`);
        console.log(`      Criada em: ${sub.created_at}`);
        
        // Verificar se as datas são de 1969 (epoch time issue)
        if (sub.current_period_start) {
          const startDate = new Date(sub.current_period_start);
          if (startDate.getFullYear() === 1969) {
            console.log(`      ⚠️ PROBLEMA: Data de início é 1969 (possível epoch time)`);
          }
        }
        
        if (sub.current_period_end) {
          const endDate = new Date(sub.current_period_end);
          if (endDate.getFullYear() === 1969) {
            console.log(`      ⚠️ PROBLEMA: Data de fim é 1969 (possível epoch time)`);
          }
        }
      });
    } else {
      console.log('❌ Nenhuma assinatura encontrada');
    }

    // 5. Diagnóstico dos problemas
    console.log('');
    console.log('5. 🔧 DIAGNÓSTICO DOS PROBLEMAS:');
    console.log('-' .repeat(40));
    
    const issues = [];
    
    if (!subscriptionData || subscriptionData.length === 0) {
      issues.push('❌ Nenhuma assinatura ativa encontrada');
    } else {
      const sub = subscriptionData[0];
      
      if (!sub.current_period_start || !sub.current_period_end) {
        issues.push('❌ Datas do período não definidas');
      } else {
        const startDate = new Date(sub.current_period_start);
        const endDate = new Date(sub.current_period_end);
        
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          issues.push('❌ Datas do período são inválidas');
        }
        
        if (startDate.getFullYear() === 1969 || endDate.getFullYear() === 1969) {
          issues.push('❌ Datas do período são de 1969 (problema de epoch time)');
        }
      }
    }
    
    if (!paymentsData || paymentsData.length === 0) {
      issues.push('❌ Nenhum histórico de pagamentos encontrado');
    }
    
    if (issues.length === 0) {
      console.log('✅ Nenhum problema detectado');
    } else {
      console.log('Problemas encontrados:');
      issues.forEach(issue => console.log(`   ${issue}`));
    }

    // 6. Sugestões de correção
    console.log('');
    console.log('6. 💡 SUGESTÕES DE CORREÇÃO:');
    console.log('-' .repeat(40));
    
    if (issues.some(issue => issue.includes('1969'))) {
      console.log('📝 Para corrigir datas de 1969:');
      console.log('   - Verificar se os dados estão sendo salvos corretamente no banco');
      console.log('   - Verificar se há conversão incorreta de timestamp');
      console.log('   - Atualizar as datas manualmente no banco se necessário');
    }
    
    if (issues.some(issue => issue.includes('pagamentos'))) {
      console.log('📝 Para corrigir histórico de pagamentos:');
      console.log('   - Verificar se a tabela payments existe e tem dados');
      console.log('   - Verificar se o user_id está sendo associado corretamente');
      console.log('   - Verificar se os webhooks do Stripe estão funcionando');
    }
    
    if (issues.some(issue => issue.includes('assinatura ativa'))) {
      console.log('📝 Para corrigir assinatura não encontrada:');
      console.log('   - Verificar se o usuário tem uma assinatura válida');
      console.log('   - Verificar se o status da assinatura está correto');
      console.log('   - Sincronizar dados com o Stripe se necessário');
    }

  } catch (error) {
    console.error('❌ Erro durante o debug:', error);
  }
}

// Executar o debug
debugSubscriptionPageIssue().then(() => {
  console.log('');
  console.log('🏁 Debug concluído');
  process.exit(0);
}).catch(error => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});