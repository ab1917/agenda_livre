import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const instanceName = 'prof_cfa132bd_c693_44ab_9ea0_f9bcb715cdcd';

async function analyzeWebhookTables() {
  console.log('=== ANÁLISE DAS TABELAS DE WEBHOOK ===\n');
  
  // 1. Verificar tabela whatsapp_connection
  console.log('1. TABELA whatsapp_connection:');
  const { data: connections, error: connError } = await supabase
    .from('whatsapp_connection')
    .select('*')
    .eq('instance_name', instanceName);
  
  if (connError) {
    console.error('Erro ao consultar whatsapp_connection:', connError);
  } else {
    console.log('Dados encontrados:', JSON.stringify(connections, null, 2));
  }
  
  // 2. Verificar tabela whatsapp_configs
  console.log('\n2. TABELA whatsapp_configs:');
  const { data: configs, error: configError } = await supabase
    .from('whatsapp_configs')
    .select('*')
    .eq('instance_name', instanceName);
  
  if (configError) {
    console.error('Erro ao consultar whatsapp_configs:', configError);
  } else {
    console.log('Dados encontrados:', JSON.stringify(configs, null, 2));
  }
  
  // 3. Verificar tabela whatsapp_interactions
  console.log('\n3. TABELA whatsapp_interactions:');
  const { data: interactions, error: interError } = await supabase
    .from('whatsapp_interactions')
    .select('*')
    .eq('instance_name', instanceName)
    .limit(5);
  
  if (interError) {
    console.error('Erro ao consultar whatsapp_interactions:', interError);
  } else {
    console.log('Últimas 5 interações:', JSON.stringify(interactions, null, 2));
  }
  
  // 4. Verificar todas as instâncias na tabela whatsapp_connection
  console.log('\n4. TODAS AS INSTÂNCIAS em whatsapp_connection:');
  const { data: allConnections, error: allConnError } = await supabase
    .from('whatsapp_connection')
    .select('instance_name, status, webhook_url, created_at, updated_at');
  
  if (allConnError) {
    console.error('Erro ao consultar todas as conexões:', allConnError);
  } else {
    console.log('Total de instâncias:', allConnections.length);
    allConnections.forEach(conn => {
      console.log(`- ${conn.instance_name}: status=${conn.status}, webhook=${conn.webhook_url || 'N/A'}`);
    });
  }
  
  // 5. Verificar configurações de webhook em whatsapp_configs
  console.log('\n5. CONFIGURAÇÕES DE WEBHOOK em whatsapp_configs:');
  const { data: webhookConfigs, error: webhookError } = await supabase
    .from('whatsapp_configs')
    .select('instance_name, webhook_url, webhook_events, webhook_base64');
  
  if (webhookError) {
    console.error('Erro ao consultar configurações de webhook:', webhookError);
  } else {
    console.log('Configurações de webhook encontradas:', webhookConfigs.length);
    webhookConfigs.forEach(config => {
      console.log(`- ${config.instance_name}:`);
      console.log(`  URL: ${config.webhook_url || 'N/A'}`);
      console.log(`  Events: ${config.webhook_events || 'N/A'}`);
      console.log(`  Base64: ${config.webhook_base64 || 'N/A'}`);
    });
  }
}

analyzeWebhookTables().catch(console.error);