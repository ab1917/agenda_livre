const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkWhatsAppSetup() {
  console.log('🔍 Verificando configuração WhatsApp...');
  
  try {
    // Buscar profissional de teste
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name')
      .limit(1);
    
    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
      return;
    }
    
    if (!professionals || professionals.length === 0) {
      console.log('❌ Nenhum profissional encontrado');
      return;
    }
    
    const professional = professionals[0];
    console.log(`👨‍⚕️ Profissional: ${professional.name} (${professional.id})`);
    
    // Verificar configuração WhatsApp
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professional.id);
    
    if (configError) {
      console.error('❌ Erro ao buscar configurações WhatsApp:', configError);
    } else {
      console.log('\n📱 Configurações WhatsApp:');
      if (configs && configs.length > 0) {
        configs.forEach(config => {
          console.log(`   ID: ${config.id}`);
          console.log(`   Lembrete habilitado: ${config.reminder_enabled}`);
          console.log(`   Template: ${config.reminder_template ? 'Configurado' : 'Padrão'}`);
        });
      } else {
        console.log('   ❌ Nenhuma configuração encontrada');
      }
    }
    
    // Verificar conexões WhatsApp
    const { data: connections, error: connError } = await supabase
      .from('whatsapp_connection')
      .select('*');
    
    if (connError) {
      console.error('❌ Erro ao buscar conexões WhatsApp:', connError);
    } else {
      console.log('\n🔗 Conexões WhatsApp:');
      if (connections && connections.length > 0) {
        connections.forEach(conn => {
          console.log(`   Instância: ${conn.instance_name}`);
          console.log(`   Status: ${conn.status}`);
          console.log(`   URL API: ${conn.evolution_api_url}`);
          console.log(`   Chave API: ${conn.evolution_api_key ? 'Configurada' : 'Não configurada'}`);
          console.log('   ---');
        });
      } else {
        console.log('   ❌ Nenhuma conexão encontrada');
      }
    }
    
    // Criar configuração de teste se não existir
    if (!configs || configs.length === 0) {
      console.log('\n🔧 Criando configuração WhatsApp de teste...');
      const { data: newConfig, error: createError } = await supabase
        .from('whatsapp_configs')
        .insert({
          professional_id: professional.id,
          reminder_enabled: true,
          reminder_template: null // Usar template padrão
        })
        .select()
        .single();
      
      if (createError) {
        console.error('❌ Erro ao criar configuração:', createError);
      } else {
        console.log('✅ Configuração criada:', newConfig.id);
      }
    }
    
    // Criar conexão de teste se não existir
    if (!connections || connections.length === 0) {
      console.log('\n🔧 Criando conexão WhatsApp de teste...');
      const { data: newConnection, error: createConnError } = await supabase
        .from('whatsapp_connection')
        .insert({
          instance_name: 'test-instance',
          status: 'connected',
          evolution_api_url: 'https://evolution-api.example.com',
          evolution_api_key: 'test-api-key'
        })
        .select()
        .single();
      
      if (createConnError) {
        console.error('❌ Erro ao criar conexão:', createConnError);
      } else {
        console.log('✅ Conexão criada:', newConnection.id);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro durante verificação:', error.message);
  }
}

checkWhatsAppSetup();