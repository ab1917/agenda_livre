const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// IDs de teste
const PROFESSIONAL_ID = '7498c2be-af39-4e8b-b087-2a08a15cbb47';
const USER_ID = 'b8f7e2d1-4c3a-4b5e-8f9a-1b2c3d4e5f6g';

async function testWhatsAppModule() {
  console.log('🔍 Testando módulo WhatsApp...');
  
  try {
    // 1. Testar acesso à tabela whatsapp_configs
    console.log('\n1. Testando acesso a whatsapp_configs...');
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    if (configError) {
      console.error('❌ Erro ao acessar whatsapp_configs:', configError);
    } else {
      console.log('✅ Configurações encontradas:', configs?.length || 0);
      if (configs && configs.length > 0) {
        console.log('📋 Primeira configuração:', configs[0]);
      }
    }
    
    // 2. Testar acesso à tabela whatsapp_connection
    console.log('\n2. Testando acesso a whatsapp_connection...');
    const { data: connections, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    if (connectionError) {
      console.error('❌ Erro ao acessar whatsapp_connection:', connectionError);
    } else {
      console.log('✅ Conexões encontradas:', connections?.length || 0);
      if (connections && connections.length > 0) {
        console.log('📋 Primeira conexão:', connections[0]);
      }
    }
    
    // 3. Testar acesso à tabela professionals
    console.log('\n3. Testando acesso a professionals...');
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', PROFESSIONAL_ID)
      .single();
    
    if (profError) {
      console.error('❌ Erro ao acessar professionals:', profError);
    } else {
      console.log('✅ Profissional encontrado:', professional?.name || 'N/A');
    }
    
    // 4. Testar acesso à tabela automation_logs
    console.log('\n4. Testando acesso a automation_logs...');
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .limit(5);
    
    if (logsError) {
      console.error('❌ Erro ao acessar automation_logs:', logsError);
    } else {
      console.log('✅ Logs encontrados:', logs?.length || 0);
    }
    
    // 5. Testar criação de configuração temporária
    console.log('\n5. Testando criação de configuração temporária...');
    const tempConfig = {
      professional_id: PROFESSIONAL_ID,
      instance_id: 'test_instance_' + Date.now(),
      is_active: false,
      confirmation_enabled: true,
      reminder_enabled: true,
      confirmation_delay_minutes: 5,
      reminder_delay_hours: 24,
      confirmation_template: 'Olá {cliente_nome}, sua consulta está confirmada para {data_hora}.',
      reminder_template: 'Lembrete: você tem uma consulta amanhã às {hora}.'
    };
    
    const { data: newConfig, error: createError } = await supabase
      .from('whatsapp_configs')
      .insert(tempConfig)
      .select()
      .single();
    
    if (createError) {
      console.error('❌ Erro ao criar configuração:', createError);
    } else {
      console.log('✅ Configuração criada:', newConfig?.id);
      
      // Limpar configuração de teste
      await supabase
        .from('whatsapp_configs')
        .delete()
        .eq('id', newConfig.id);
      console.log('🧹 Configuração de teste removida');
    }
    
    // 6. Testar verificação de status de instância (simulado)
    console.log('\n6. Testando verificação de status...');
    const instanceId = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
    console.log('📱 Instance ID para teste:', instanceId);
    
    // Simular verificação de status
    const mockStatus = {
      connected: true,
      phoneNumber: '+5511999999999',
      instanceId: instanceId,
      status: 'open'
    };
    console.log('✅ Status simulado:', mockStatus);
    
    console.log('\n🎉 Teste do módulo WhatsApp concluído!');
    
  } catch (error) {
    console.error('❌ Erro geral no teste:', error);
  }
}

// Executar teste
testWhatsAppModule().then(() => {
  console.log('\n✅ Teste finalizado');
  process.exit(0);
}).catch(error => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});