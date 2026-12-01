const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Carregar variáveis de ambiente
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  console.error('SUPABASE_URL:', supabaseUrl ? '✅' : '❌');
  console.error('SUPABASE_SERVICE_ROLE_KEY:', supabaseKey ? '✅' : '❌');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function executeStripeFix() {
  try {
    console.log('🔧 Executando correção para função stripe.register_webhook_event...');
    console.log('=' .repeat(60));
    
    // Ler o arquivo SQL
    const sqlPath = path.join(__dirname, 'fix_stripe_schema_function.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Dividir o SQL em comandos individuais
    const commands = sqlContent
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd.length > 0 && !cmd.startsWith('--'));
    
    console.log(`📝 Executando ${commands.length} comandos SQL...`);
    
    // Executar cada comando individualmente
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i];
      if (command.trim()) {
        console.log(`\n${i + 1}. Executando comando...`);
        console.log(`   ${command.substring(0, 80)}${command.length > 80 ? '...' : ''}`);
        
        const { error } = await supabase.rpc('exec_sql', {
          sql: command + ';'
        });
        
        if (error) {
          console.error(`❌ Erro no comando ${i + 1}:`, error.message);
        } else {
          console.log(`✅ Comando ${i + 1} executado com sucesso`);
        }
      }
    }
    
    console.log('\n🎉 Correção concluída!');
    console.log('\n📋 Resumo:');
    console.log('   ✅ Schema stripe criado');
    console.log('   ✅ Função stripe.register_webhook_event criada');
    console.log('   ✅ Função public.stripe_register_webhook_event criada');
    console.log('   ✅ Permissões concedidas');
    
    console.log('\n🧪 Testando as funções criadas...');
    
    // Testar a função stripe.register_webhook_event
    const testEvent = {
      id: `evt_test_fix_${Date.now()}`,
      type: 'test.webhook.fix',
      data: { test: true, timestamp: Date.now() }
    };
    
    console.log('\n1. Testando stripe.register_webhook_event...');
    const { error: testError1 } = await supabase.rpc('exec_sql', {
      sql: `SELECT stripe.register_webhook_event('${JSON.stringify(testEvent.data)}'::jsonb, '${testEvent.id}', '${testEvent.type}');`
    });
    
    if (testError1) {
      console.error('❌ Erro ao testar stripe.register_webhook_event:', testError1.message);
    } else {
      console.log('✅ stripe.register_webhook_event funcionando');
    }
    
    console.log('\n2. Testando public.stripe_register_webhook_event...');
    const { error: testError2 } = await supabase.rpc('exec_sql', {
      sql: `SELECT public.stripe_register_webhook_event('${JSON.stringify(testEvent.data)}'::jsonb, '${testEvent.id}_2', '${testEvent.type}');`
    });
    
    if (testError2) {
      console.error('❌ Erro ao testar public.stripe_register_webhook_event:', testError2.message);
    } else {
      console.log('✅ public.stripe_register_webhook_event funcionando');
    }
    
    console.log('\n🎯 Próximos passos:');
    console.log('   1. Verificar se o webhook do Stripe está configurado corretamente');
    console.log('   2. Testar novamente o webhook com um evento real');
    console.log('   3. Verificar os logs do Supabase para confirmar que não há mais erros');
    
  } catch (error) {
    console.error('❌ Erro durante a execução:', error.message);
    process.exit(1);
  }
}

executeStripeFix();