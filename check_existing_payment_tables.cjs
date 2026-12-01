#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkExistingTables() {
  console.log('🔍 Verificando tabelas existentes relacionadas ao sistema de pagamento...\n');

  try {
    // Lista de tabelas para verificar
    const tablesToCheck = [
      'payment_blocked_access_logs',
      'payment_notification_templates',
      'payment_notification_logs',
      'billing_cycles',
      'subscriptions',
      'plan_limits',
      'stripe_payments',
      'payment_logs'
    ];

    console.log('📋 Verificando existência das tabelas:\n');

    for (const tableName of tablesToCheck) {
      try {
        // Tentar fazer uma query simples para verificar se a tabela existe
        const { data, error, count } = await supabase
          .from(tableName)
          .select('*', { count: 'exact', head: true })
          .limit(1);

        if (error) {
          if (error.code === 'PGRST106' || error.message.includes('does not exist')) {
            console.log(`❌ ${tableName}: NÃO EXISTE`);
          } else {
            console.log(`⚠️  ${tableName}: ERRO - ${error.message}`);
          }
        } else {
          console.log(`✅ ${tableName}: EXISTE (${count || 0} registros)`);
        }
      } catch (err) {
        console.log(`❌ ${tableName}: NÃO EXISTE ou ERRO DE ACESSO`);
      }
    }

    console.log('\n🔍 Verificando estrutura das tabelas existentes:\n');

    // Verificar estrutura das tabelas principais
    const mainTables = ['subscriptions', 'plan_limits'];
    
    for (const tableName of mainTables) {
      try {
        console.log(`📊 Estrutura da tabela ${tableName}:`);
        
        // Buscar alguns registros para ver a estrutura
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(3);

        if (error) {
          console.log(`   ❌ Erro ao acessar: ${error.message}`);
        } else if (data && data.length > 0) {
          console.log(`   ✅ Colunas encontradas:`, Object.keys(data[0]).join(', '));
          console.log(`   📝 Exemplo de registro:`, JSON.stringify(data[0], null, 2));
        } else {
          console.log(`   ⚠️  Tabela vazia`);
        }
        console.log('');
      } catch (err) {
        console.log(`   ❌ Erro ao verificar estrutura: ${err.message}\n`);
      }
    }

    // Verificar funções existentes
    console.log('🔧 Verificando funções existentes:\n');
    
    const functionsToCheck = [
      'check_payment_overdue_status',
      'is_feature_blocked',
      'get_user_plan_limits'
    ];

    for (const funcName of functionsToCheck) {
      try {
        // Tentar executar a função com parâmetros de teste
        let testResult;
        
        if (funcName === 'check_payment_overdue_status') {
          testResult = await supabase.rpc(funcName, {
            p_user_id: '00000000-0000-0000-0000-000000000000'
          });
        } else if (funcName === 'is_feature_blocked') {
          testResult = await supabase.rpc(funcName, {
            p_user_id: '00000000-0000-0000-0000-000000000000',
            p_feature: 'appointments'
          });
        } else if (funcName === 'get_user_plan_limits') {
          testResult = await supabase.rpc(funcName, {
            p_user_id: '00000000-0000-0000-0000-000000000000'
          });
        }

        if (testResult.error) {
          if (testResult.error.message.includes('does not exist')) {
            console.log(`❌ ${funcName}: NÃO EXISTE`);
          } else {
            console.log(`⚠️  ${funcName}: EXISTE mas com erro - ${testResult.error.message}`);
          }
        } else {
          console.log(`✅ ${funcName}: EXISTE e funcional`);
        }
      } catch (err) {
        console.log(`❌ ${funcName}: NÃO EXISTE ou ERRO`);
      }
    }

    // Verificar políticas RLS
    console.log('\n🔒 Verificando políticas RLS existentes:\n');
    
    try {
      const { data: policies, error } = await supabase
        .from('pg_policies')
        .select('schemaname, tablename, policyname, permissive, roles, cmd, qual')
        .in('tablename', tablesToCheck);

      if (error) {
        console.log('⚠️  Não foi possível verificar políticas RLS');
      } else if (policies && policies.length > 0) {
        console.log('✅ Políticas RLS encontradas:');
        policies.forEach(policy => {
          console.log(`   • ${policy.tablename}.${policy.policyname} (${policy.cmd})`);
        });
      } else {
        console.log('❌ Nenhuma política RLS encontrada para as tabelas verificadas');
      }
    } catch (err) {
      console.log('⚠️  Erro ao verificar políticas RLS');
    }

    // Verificar dados de teste
    console.log('\n📊 Verificando dados existentes:\n');
    
    try {
      // Contar usuários com assinaturas
      const { count: subscriptionsCount } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true });

      console.log(`📈 Assinaturas ativas: ${subscriptionsCount || 0}`);

      // Contar plan_limits
      const { count: planLimitsCount } = await supabase
        .from('plan_limits')
        .select('*', { count: 'exact', head: true });

      console.log(`📊 Plan limits configurados: ${planLimitsCount || 0}`);

      // Verificar se há dados de pagamento Stripe
      try {
        const { count: stripePaymentsCount } = await supabase
          .from('stripe_payments')
          .select('*', { count: 'exact', head: true });

        console.log(`💳 Pagamentos Stripe: ${stripePaymentsCount || 0}`);
      } catch (err) {
        console.log(`💳 Pagamentos Stripe: Tabela não existe`);
      }

    } catch (err) {
      console.log('⚠️  Erro ao verificar dados existentes');
    }

    console.log('\n📋 RESUMO DA VERIFICAÇÃO:');
    console.log('=====================================');
    console.log('✅ Tabelas principais (subscriptions, plan_limits) devem existir');
    console.log('❌ Tabelas de bloqueio provavelmente não existem ainda');
    console.log('❌ Funções de verificação de bloqueio não existem');
    console.log('⚠️  Sistema de bloqueio precisa ser implementado');

  } catch (error) {
    console.error('❌ Erro geral na verificação:', error);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  checkExistingTables()
    .then(() => {
      console.log('\n✨ Verificação concluída!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Erro fatal:', error);
      process.exit(1);
    });
}

module.exports = { checkExistingTables };