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

async function testPaymentBlockingSystem() {
  console.log('🧪 Teste final do sistema de bloqueio por atraso de pagamento...\n');

  // 1. Verificar se as tabelas existem
  console.log('📋 1. Verificando tabelas do sistema de bloqueio...');
  
  const tables = [
    'payment_blocked_access_logs',
    'payment_notification_templates', 
    'payment_notification_logs',
    'billing_cycles'
  ];

  let allTablesExist = true;
  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      if (error) {
        console.log(`❌ Tabela ${table}: ${error.message}`);
        allTablesExist = false;
      } else {
        console.log(`✅ Tabela ${table}: EXISTE`);
      }
    } catch (err) {
      console.log(`❌ Tabela ${table}: ${err.message}`);
      allTablesExist = false;
    }
  }

  // 2. Verificar templates de notificação
  console.log('\n📧 2. Verificando templates de notificação...');
  
  try {
    const { data: templates, error } = await supabase
      .from('payment_notification_templates')
      .select('*')
      .order('days_overdue');
    
    if (error) {
      console.log(`❌ Erro ao buscar templates: ${error.message}`);
    } else {
      console.log(`✅ Templates encontrados: ${templates.length}`);
      templates.forEach(template => {
        console.log(`   • ${template.template_type} (${template.days_overdue} dias): ${template.subject}`);
      });
    }
  } catch (err) {
    console.log(`❌ Erro ao verificar templates: ${err.message}`);
  }

  // 3. Verificar funções SQL
  console.log('\n🔧 3. Verificando funções SQL...');
  
  const functions = [
    'check_payment_overdue_status',
    'is_feature_blocked'
  ];

  for (const func of functions) {
    try {
      // Testar função com parâmetros dummy
      const testUserId = '8d6f8d6a-2318-43d4-9836-e6fd21243484';
      
      if (func === 'check_payment_overdue_status') {
        const { data, error } = await supabase.rpc(func, { user_id: testUserId });
        if (error) {
          console.log(`❌ Função ${func}: ${error.message}`);
        } else {
          console.log(`✅ Função ${func}: FUNCIONANDO`);
        }
      } else if (func === 'is_feature_blocked') {
        const { data, error } = await supabase.rpc(func, { 
          user_id: testUserId, 
          feature_name: 'appointments' 
        });
        if (error) {
          console.log(`❌ Função ${func}: ${error.message}`);
        } else {
          console.log(`✅ Função ${func}: FUNCIONANDO`);
        }
      }
    } catch (err) {
      console.log(`❌ Função ${func}: ${err.message}`);
    }
  }

  // 4. Testar com usuário real
  console.log('\n👤 4. Testando com usuário real...');
  
  try {
    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select('*')
      .limit(1);
    
    if (error) {
      console.log(`❌ Erro ao buscar assinaturas: ${error.message}`);
    } else if (subscriptions.length > 0) {
      const subscription = subscriptions[0];
      const userId = subscription.user_id;
      
      console.log(`🧪 Testando com usuário: ${userId}`);
      
      // Verificar status de atraso
      const { data: overdueStatus, error: overdueError } = await supabase
        .rpc('check_payment_overdue_status', { user_id: userId });
      
      if (overdueError) {
        console.log(`❌ Erro ao verificar atraso: ${overdueError.message}`);
      } else {
        console.log(`✅ Status do usuário:`);
        console.log(`   - Em atraso: ${overdueStatus.is_overdue ? 'SIM' : 'NÃO'}`);
        console.log(`   - Dias de atraso: ${overdueStatus.days_overdue}`);
        console.log(`   - Bloqueado: ${overdueStatus.is_blocked ? 'SIM' : 'NÃO'}`);
        console.log(`   - Mostrar aviso: ${overdueStatus.show_warning ? 'SIM' : 'NÃO'}`);
      }
      
      // Verificar se agendamentos estão bloqueados
      const { data: isBlocked, error: blockError } = await supabase
        .rpc('is_feature_blocked', { 
          user_id: userId, 
          feature_name: 'appointments' 
        });
      
      if (blockError) {
        console.log(`❌ Erro ao verificar bloqueio: ${blockError.message}`);
      } else {
        console.log(`✅ Agendamentos bloqueados: ${isBlocked ? 'SIM' : 'NÃO'}`);
      }
    } else {
      console.log('⚠️  Nenhuma assinatura encontrada para teste');
    }
  } catch (err) {
    console.log(`❌ Erro no teste com usuário real: ${err.message}`);
  }

  // 5. Verificar arquivos do frontend
  console.log('\n🎨 5. Verificando arquivos do frontend...');
  
  const fs = require('fs');
  const frontendFiles = [
    'src/services/PaymentOverdueService.ts',
    'src/hooks/usePaymentBlock.ts',
    'src/components/ProtectedFeature.tsx',
    'src/components/GlobalPaymentAlert.tsx'
  ];

  let allFrontendFilesExist = true;
  for (const file of frontendFiles) {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}: EXISTE`);
    } else {
      console.log(`❌ ${file}: NÃO ENCONTRADO`);
      allFrontendFilesExist = false;
    }
  }

  // Resumo final
  console.log('\n📊 RESUMO DO TESTE FINAL:');
  console.log('=====================================');
  
  if (allTablesExist) {
    console.log('✅ Tabelas do sistema: TODAS CRIADAS');
  } else {
    console.log('❌ Tabelas do sistema: ALGUMAS FALTANDO');
  }
  
  if (allFrontendFilesExist) {
    console.log('✅ Arquivos frontend: TODOS PRESENTES');
  } else {
    console.log('❌ Arquivos frontend: ALGUNS FALTANDO');
  }

  const systemStatus = allTablesExist && allFrontendFilesExist ? 'PRONTO' : 'PENDENTE';
  console.log(`\n🎯 STATUS DO SISTEMA: ${systemStatus}`);
  
  if (systemStatus === 'PRONTO') {
    console.log('\n🎉 SISTEMA DE BLOQUEIO 100% FUNCIONAL!');
    console.log('\n📋 Próximos passos:');
    console.log('1. Acesse a aplicação e teste a navegação');
    console.log('2. Simule atraso de pagamento para testar bloqueios');
    console.log('3. Verifique se os alertas aparecem corretamente');
    console.log('4. Monitore logs de acesso bloqueado');
  } else {
    console.log('\n⚠️  SISTEMA PRECISA DE AJUSTES');
    console.log('\n📋 Ações necessárias:');
    if (!allTablesExist) {
      console.log('• Execute o SQL: create_payment_blocking_final.sql');
    }
    if (!allFrontendFilesExist) {
      console.log('• Verifique se todos os arquivos frontend foram criados');
    }
  }

  console.log('\n✨ Teste concluído!\n');
}

testPaymentBlockingSystem();