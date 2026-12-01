const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
);

async function debugSubscriptionDataSource() {
  console.log('🔍 Investigando fonte dos dados de assinatura...\n');
  
  try {
    // 1. Verificar todas as tabelas relacionadas a assinatura
    console.log('1. Verificando tabelas de assinatura...');
    
    const tables = ['subscriptions', 'plan_limits', 'stripe_payments', 'plans'];
    
    for (const table of tables) {
      console.log(`\n📋 Tabela: ${table}`);
      
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact' })
        .limit(5);
      
      if (error) {
        console.error(`❌ Erro ao consultar ${table}:`, error.message);
        continue;
      }
      
      console.log(`✅ Registros encontrados: ${count || 0}`);
      
      if (data && data.length > 0) {
        console.log('📄 Primeiros registros:');
        data.forEach((record, index) => {
          console.log(`  ${index + 1}. ID: ${record.id || record.user_id || 'N/A'}`);
          
          // Mostrar campos relevantes para cada tabela
          if (table === 'subscriptions') {
            console.log(`     Plan: ${record.plan_id}, Status: ${record.status}`);
            console.log(`     Period End: ${record.current_period_end}`);
          } else if (table === 'plan_limits') {
            console.log(`     Plan: ${record.plan_id}, User: ${record.user_id}`);
            console.log(`     Period: ${record.current_period_start} → ${record.current_period_end}`);
            console.log(`     Appointments: ${record.appointments_used}/${record.appointments_limit}`);
            console.log(`     WhatsApp: ${record.whatsapp_messages_used}/${record.whatsapp_messages_limit}`);
          } else if (table === 'stripe_payments') {
            console.log(`     User: ${record.user_id}, Amount: ${record.amount_cents}`);
            console.log(`     Payment Date: ${record.payment_date}`);
            console.log(`     Next Billing: ${record.next_billing_date}`);
          } else if (table === 'plans') {
            console.log(`     Code: ${record.code}, Name: ${record.name}`);
            console.log(`     Price: ${record.price_monthly}`);
          }
        });
      }
    }
    
    // 2. Verificar se há dados específicos que podem estar causando o problema
    console.log('\n\n2. Procurando dados específicos que podem causar a data "31 de agosto"...');
    
    // Verificar plan_limits com datas suspeitas
    const { data: suspiciousLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .or('current_period_end.like.*2025-08-31*,current_period_end.like.*2025-08-30*,current_period_end.like.*2025-09-01*');
    
    if (!limitsError && suspiciousLimits && suspiciousLimits.length > 0) {
      console.log('🚨 Encontrados registros suspeitos em plan_limits:');
      suspiciousLimits.forEach(record => {
        console.log(`  User: ${record.user_id}`);
        console.log(`  Period End: ${record.current_period_end}`);
        console.log(`  Created: ${record.created_at}`);
        console.log(`  Updated: ${record.updated_at}`);
        console.log('  ---');
      });
    } else {
      console.log('✅ Nenhum registro suspeito encontrado em plan_limits');
    }
    
    // 3. Verificar funções RPC que podem estar retornando dados hardcoded
    console.log('\n3. Testando funções RPC...');
    
    // Testar com um user_id fictício para ver se retorna dados hardcoded
    const testUserId = 'test-user-id-' + Date.now();
    
    const { data: rpcResult, error: rpcError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: testUserId });
    
    if (!rpcError && rpcResult) {
      console.log('🚨 ATENÇÃO: RPC retornou dados para usuário inexistente!');
      console.log('Isso indica que pode haver dados hardcoded na função:');
      console.log(JSON.stringify(rpcResult, null, 2));
    } else {
      console.log('✅ RPC não retorna dados hardcoded para usuários inexistentes');
    }
    
    // 4. Verificar se há dados de teste no código
    console.log('\n4. Verificando possíveis fontes de dados de teste...');
    
    // Simular uma consulta como a aplicação faria
    const { data: appSimulation, error: appError } = await supabase
      .from('subscriptions')
      .select(`
        id,
        plan_id,
        stripe_subscription_id,
        stripe_customer_id,
        status,
        current_period_end,
        cancel_at_period_end,
        plans(code, name, price)
      `)
      .eq('user_id', testUserId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (!appError && appSimulation && appSimulation.length > 0) {
      console.log('🚨 PROBLEMA: Encontrados dados de assinatura para usuário de teste!');
      console.log(JSON.stringify(appSimulation, null, 2));
    } else {
      console.log('✅ Nenhum dado de assinatura encontrado para usuário de teste');
    }
    
    // 5. Verificar se há dados com datas específicas problemáticas
    console.log('\n5. Procurando por padrões de data problemáticos...');
    
    const problematicDates = [
      '2025-08-31',
      '2025-08-30', 
      '2025-09-01'
    ];
    
    for (const date of problematicDates) {
      console.log(`\n🔍 Procurando por data: ${date}`);
      
      // Verificar em plan_limits
      const { data: limitsWithDate, error: limitsDateError } = await supabase
        .from('plan_limits')
        .select('user_id, current_period_end, created_at')
        .like('current_period_end', `${date}%`);
      
      if (!limitsDateError && limitsWithDate && limitsWithDate.length > 0) {
        console.log(`  📋 Encontrados ${limitsWithDate.length} registros em plan_limits`);
        limitsWithDate.forEach(record => {
          console.log(`    User: ${record.user_id}, End: ${record.current_period_end}`);
        });
      }
      
      // Verificar em stripe_payments
      const { data: paymentsWithDate, error: paymentsDateError } = await supabase
        .from('stripe_payments')
        .select('user_id, next_billing_date, payment_date')
        .like('next_billing_date', `${date}%`);
      
      if (!paymentsDateError && paymentsWithDate && paymentsWithDate.length > 0) {
        console.log(`  💳 Encontrados ${paymentsWithDate.length} registros em stripe_payments`);
        paymentsWithDate.forEach(record => {
          console.log(`    User: ${record.user_id}, Next Billing: ${record.next_billing_date}`);
        });
      }
    }
    
    console.log('\n✅ Investigação concluída!');
    console.log('\n📋 RESUMO:');
    console.log('- Se não foram encontrados dados suspeitos no banco, o problema pode estar:');
    console.log('  1. No código frontend (dados hardcoded ou fallbacks)');
    console.log('  2. Em funções RPC que retornam dados padrão');
    console.log('  3. Em lógica de fallback no DateFormatterService');
    console.log('  4. Em dados de cache do navegador');
    
  } catch (error) {
    console.error('❌ Erro durante a investigação:', error);
  }
}

// Executar a função
debugSubscriptionDataSource();