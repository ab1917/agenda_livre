#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function executeUnifiedDashboardSQL() {
  console.log('📊 Executando SQL da unificação do dashboard...');
  
  try {
    // Ler o arquivo SQL
    const sqlContent = fs.readFileSync('create_increment_usage_function.sql', 'utf8');
    
    // Dividir em comandos individuais
    const commands = sqlContent
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd.length > 0 && !cmd.startsWith('--'));
    
    console.log(`📝 Encontrados ${commands.length} comandos SQL para executar...`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i];
      console.log(`\n⏳ Executando comando ${i + 1}/${commands.length}...`);
      
      try {
        // Executar comando SQL diretamente
        const { data, error } = await supabase.rpc('exec', { query: command });
        
        if (error) {
          console.log(`⚠️ Comando ${i + 1} falhou:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Comando ${i + 1} executado com sucesso`);
          successCount++;
        }
      } catch (err) {
        // Se não existe função exec, tentar executar diretamente
        try {
          const { error } = await supabase.from('_').select('*').limit(0);
          // Usar uma abordagem diferente - executar via query raw
          console.log(`⚠️ Comando ${i + 1} não pôde ser executado via RPC`);
          errorCount++;
        } catch (directErr) {
          console.log(`⚠️ Comando ${i + 1} falhou:`, directErr.message);
          errorCount++;
        }
      }
    }
    
    console.log(`\n📊 RESUMO DA EXECUÇÃO:`);
    console.log(`✅ Comandos executados com sucesso: ${successCount}`);
    console.log(`⚠️ Comandos com erro: ${errorCount}`);
    
    // Testar se as funções foram criadas
    console.log('\n🧪 Testando funções criadas...');
    
    try {
      const { data, error } = await supabase.rpc('get_unified_dashboard_metrics', { 
        p_user_id: '8d6f8d6a-2318-43d4-9836-e6fd21243484' 
      });
      
      if (error) {
        console.log('❌ get_unified_dashboard_metrics não foi criada:', error.message);
      } else {
        console.log('✅ get_unified_dashboard_metrics funcionando!');
        if (data) {
          console.log('📊 Dados de exemplo:', JSON.stringify(data, null, 2));
        }
      }
    } catch (err) {
      console.log('❌ Erro ao testar get_unified_dashboard_metrics:', err.message);
    }
    
    try {
      const { data, error } = await supabase.rpc('sync_real_usage_to_plan_limits', { 
        p_user_id: '8d6f8d6a-2318-43d4-9836-e6fd21243484' 
      });
      
      if (error) {
        console.log('❌ sync_real_usage_to_plan_limits não foi criada:', error.message);
      } else {
        console.log('✅ sync_real_usage_to_plan_limits funcionando!');
      }
    } catch (err) {
      console.log('❌ Erro ao testar sync_real_usage_to_plan_limits:', err.message);
    }
    
    console.log('\n🎯 INSTRUÇÕES PARA EXECUÇÃO MANUAL:');
    console.log('=====================================');
    console.log('Se as funções não foram criadas automaticamente, execute manualmente no Supabase:');
    console.log('1. Acesse o Supabase Dashboard');
    console.log('2. Vá para SQL Editor');
    console.log('3. Cole o conteúdo do arquivo: create_increment_usage_function.sql');
    console.log('4. Execute o SQL');
    console.log('5. Verifique se as funções foram criadas');
    
    console.log('\n✨ Execução concluída!');
    
  } catch (error) {
    console.error('❌ Erro na execução:', error);
  }
}

executeUnifiedDashboardSQL();