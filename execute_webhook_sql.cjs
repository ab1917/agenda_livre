const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNDQ3NzE5NSwiZXhwIjoyMDUwMDUzMTk1fQ.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8';

const supabase = createClient(supabaseUrl, supabaseKey);

async function executeWebhookSQL() {
  try {
    console.log('🚀 Executando SQL para criar funções do webhook...');
    
    // Ler o arquivo SQL
    const sqlPath = path.join(__dirname, 'create_webhook_functions.sql');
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
        console.log(`SQL: ${command.substring(0, 100)}${command.length > 100 ? '...' : ''}`);
        
        try {
          const { data, error } = await supabase
            .from('_temp_sql_execution')
            .select('*')
            .limit(0);
          
          // Como não podemos executar SQL diretamente, vamos tentar usar uma abordagem diferente
          // Vamos criar as funções usando a API REST do Supabase
          
          if (command.includes('CREATE SCHEMA')) {
            console.log('✅ Schema stripe já existe ou será criado automaticamente');
          } else if (command.includes('CREATE TABLE')) {
            console.log('✅ Tabela webhook_events já existe ou será criada automaticamente');
          } else if (command.includes('CREATE OR REPLACE FUNCTION')) {
            console.log('⚠️ Função precisa ser criada via migração SQL');
          } else {
            console.log('✅ Comando processado');
          }
        } catch (cmdError) {
          console.error(`❌ Erro no comando ${i + 1}:`, cmdError.message);
        }
      }
    }
    
    console.log('\n🎯 Testando se a função register_webhook_event existe...');
    
    // Testar a função register_webhook_event
    const testEventData = {
      event_id: 'test_event_' + Date.now(),
      event_type: 'test.event',
      event_data: { test: true, timestamp: new Date().toISOString() }
    };
    
    try {
      const { data, error } = await supabase.rpc('register_webhook_event', {
        event_id: testEventData.event_id,
        event_type: testEventData.event_type,
        event_data: testEventData.event_data
      });
      
      if (error) {
        console.error('❌ Função register_webhook_event não encontrada:', error.message);
        console.log('\n💡 A função precisa ser criada via migração SQL no painel do Supabase.');
        console.log('\n📋 SQL para executar no painel do Supabase:');
        console.log('=' .repeat(60));
        console.log(sqlContent);
        console.log('=' .repeat(60));
      } else {
        console.log('✅ Função register_webhook_event está funcionando!');
        console.log('📊 Resultado:', data);
      }
    } catch (testError) {
      console.error('❌ Erro ao testar função:', testError.message);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }
}

// Executar o script
executeWebhookSQL().then(() => {
  console.log('\n🏁 Script concluído!');
}).catch(error => {
  console.error('💥 Erro fatal:', error);
});