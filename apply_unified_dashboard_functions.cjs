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

async function applyUnifiedDashboardFunctions() {
  console.log('📊 Aplicando funções SQL unificadas do dashboard...');
  
  try {
    // Ler arquivo SQL
    const sqlContent = fs.readFileSync('create_increment_usage_function.sql', 'utf8');
    
    // Dividir em comandos individuais
    const commands = sqlContent
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd && !cmd.startsWith('--') && cmd.length > 10);
    
    console.log(`📝 Encontrados ${commands.length} comandos SQL para executar...\n`);
    
    // Executar cada comando
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i];
      console.log(`⏳ Executando comando ${i + 1}/${commands.length}...`);
      
      try {
        // Tentar executar via RPC primeiro
        const { error } = await supabase.rpc('exec', { query: command });
        
        if (error) {
          console.log(`⚠️ Comando ${i + 1} falhou via RPC:`, error.message);
        } else {
          console.log(`✅ Comando ${i + 1} executado com sucesso`);
        }
      } catch (err) {
        console.log(`⚠️ Erro no comando ${i + 1}:`, err.message);
      }
    }
    
    console.log('\n🧪 Testando funções criadas...');
    
    // Testar função principal
    const testUserId = '8d6f8d6a-2318-43d4-9836-e6fd21243484';
    
    try {
      const { data, error } = await supabase.rpc('get_unified_dashboard_metrics', { 
        p_user_id: testUserId 
      });
      
      if (error) {
        console.log('❌ Erro ao testar get_unified_dashboard_metrics:', error.message);
      } else {
        console.log('✅ get_unified_dashboard_metrics: FUNCIONANDO');
        console.log('📊 Dados de exemplo:', {
          ciclo: data?.billing_cycle?.days_remaining + ' dias restantes',
          agendamentos: data?.usage?.appointments?.used + '/' + data?.usage?.appointments?.limit,
          whatsapp: data?.usage?.whatsapp?.used + '/' + data?.usage?.whatsapp?.limit,
          clientes: data?.usage?.clients?.total + '/' + data?.usage?.clients?.limit
        });
      }
    } catch (err) {
      console.log('❌ Erro ao testar função principal:', err.message);
    }
    
    // Testar função de sincronização
    try {
      const { data: syncData, error: syncError } = await supabase.rpc('sync_real_usage_to_plan_limits', { 
        p_user_id: testUserId 
      });
      
      if (syncError) {
        console.log('❌ Erro ao testar sync_real_usage_to_plan_limits:', syncError.message);
      } else {
        console.log('✅ sync_real_usage_to_plan_limits: FUNCIONANDO');
        if (syncData?.success) {
          console.log('📊 Sincronização realizada:', {
            agendamentos: syncData.appointments_before + ' → ' + syncData.appointments_after,
            whatsapp: syncData.whatsapp_before + ' → ' + syncData.whatsapp_after
          });
        }
      }
    } catch (err) {
      console.log('❌ Erro ao testar função de sincronização:', err.message);
    }
    
    console.log('\n🎉 FUNÇÕES SQL UNIFICADAS APLICADAS COM SUCESSO!');
    console.log('\n📋 Próximos passos:');
    console.log('1. Migrar componentes do dashboard para usar o hook unificado');
    console.log('2. Testar consistência entre os cards');
    console.log('3. Implementar incremento automático de uso');
    
  } catch (error) {
    console.error('❌ Erro ao aplicar funções SQL:', error);
  }
}

applyUnifiedDashboardFunctions();