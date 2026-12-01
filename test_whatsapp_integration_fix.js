// Test WhatsApp Integration Fix
// Este script testa se a correção da integração WhatsApp funcionou

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase (usar suas credenciais)
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'sua-chave-aqui';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testWhatsAppIntegration() {
  console.log('🧪 Testando integração WhatsApp...');
  
  try {
    // Testar acesso às conexões WhatsApp
    const { data: connections, error: connError } = await supabase
      .from('whatsapp_connection')
      .select('professional_id, instance_name, status, phone_number')
      .eq('status', 'connected');
    
    if (connError) {
      console.error('❌ Erro ao acessar whatsapp_connection:', connError);
      return;
    }
    
    console.log(`✅ Encontradas ${connections.length} conexões ativas`);
    
    // Testar acesso às configurações WhatsApp
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, is_active, confirmation_enabled');
    
    if (configError) {
      console.error('❌ Erro ao acessar whatsapp_configs:', configError);
      return;
    }
    
    console.log(`✅ Encontradas ${configs.length} configurações`);
    
    // Verificar se cada conexão ativa tem configuração
    for (const conn of connections) {
      const config = configs.find(c => c.professional_id === conn.professional_id);
      const status = config && config.is_active && config.confirmation_enabled ? '✅' : '❌';
      console.log(`${status} ${conn.instance_name}: ${conn.phone_number} - Config: ${config ? 'SIM' : 'NÃO'}`);
    }
    
    console.log('\n🎉 Teste concluído!');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

testWhatsAppIntegration();