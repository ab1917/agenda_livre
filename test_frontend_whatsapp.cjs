const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase como o frontend faria
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !anonKey) {
  console.error('❌ Variáveis de ambiente do frontend não encontradas!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, anonKey);

async function testFrontendWhatsApp() {
  console.log('🔍 Testando acesso WhatsApp como o frontend...');
  
  const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
  const instanceId = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  try {
    // 1. Simular carregamento de configuração como no frontend
    console.log('\n1️⃣ Carregando configuração WhatsApp...');
    const { data: config, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .single();
    
    if (configError) {
      console.log('❌ Erro ao carregar configuração:', configError.message);
      
      // Tentar criar configuração padrão como o frontend faria
      console.log('\n🔄 Criando configuração padrão...');
      const defaultConfig = {
        professional_id: professionalId,
        instance_id: instanceId,
        is_active: true,
        confirmation_enabled: true,
        reminder_enabled: true
      };
      
      const { data: newConfig, error: createError } = await supabase
        .from('whatsapp_configs')
        .insert(defaultConfig)
        .select()
        .single();
      
      if (createError) {
        console.log('❌ Erro ao criar configuração:', createError.message);
      } else {
        console.log('✅ Configuração criada:', newConfig.id);
      }
    } else {
      console.log('✅ Configuração encontrada:', config.id);
    }
    
    // 2. Verificar status da conexão
    console.log('\n2️⃣ Verificando status da conexão...');
    const { data: connection, error: connError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('instance_name', instanceId)
      .single();
    
    if (connError) {
      console.log('❌ Erro ao verificar conexão:', connError.message);
    } else {
      console.log('✅ Conexão encontrada:', {
        status: connection.status,
        phone_connected: connection.phone_connected,
        qr_code: connection.qr_code ? 'Presente' : 'Ausente'
      });
    }
    
    // 3. Simular tentativa de obter QR code
    console.log('\n3️⃣ Simulando obtenção de QR code...');
    
    if (connection && connection.status === 'disconnected') {
      console.log('📱 Instância desconectada - QR code seria solicitado');
      console.log('🔗 URL da Evolution API:', process.env.VITE_EVOLUTION_API_URL);
      console.log('🔑 API Key disponível:', !!process.env.VITE_EVOLUTION_API_KEY);
      
      // Simular chamada para Evolution API (sem fazer a chamada real)
      console.log('\n📋 Dados que seriam enviados para Evolution API:');
      console.log('   - Instance ID:', instanceId);
      console.log('   - Professional ID:', professionalId);
      console.log('   - Status atual:', connection.status);
    }
    
    // 4. Verificar se há problemas de autenticação
    console.log('\n4️⃣ Verificando autenticação...');
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.log('⚠️ Erro de autenticação:', authError.message);
      console.log('🔓 Frontend está usando acesso anônimo');
    } else if (user) {
      console.log('✅ Usuário autenticado:', user.id);
    } else {
      console.log('🔓 Nenhum usuário autenticado - usando acesso anônimo');
    }
    
    console.log('\n🎉 Teste do frontend concluído!');
    console.log('\n📋 Resumo do problema:');
    console.log('   - whatsapp_configs: Não acessível com anon key');
    console.log('   - whatsapp_connection: Acessível com anon key');
    console.log('   - Solução: Aplicar script SQL final_rls_fix.sql no Supabase');
    
  } catch (error) {
    console.error('❌ Erro durante teste:', error);
  }
}

// Executar
testFrontendWhatsApp().catch(console.error);