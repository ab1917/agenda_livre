const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase com service role key
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente não encontradas!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function createWhatsAppConfig() {
  console.log('🔧 Criando configuração WhatsApp para o usuário...');
  
  const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
  const instanceId = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  try {
    // 1. Verificar se já existe configuração
    console.log('\n1️⃣ Verificando configuração existente...');
    const { data: existingConfig, error: checkError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .single();
    
    if (checkError && checkError.code !== 'PGRST116') {
      console.log('⚠️ Erro ao verificar configuração:', checkError.message);
    }
    
    if (existingConfig) {
      console.log('✅ Configuração já existe:', {
        id: existingConfig.id,
        instance_id: existingConfig.instance_id,
        is_active: existingConfig.is_active
      });
      
      // Atualizar a configuração existente se necessário
      if (existingConfig.instance_id !== instanceId) {
        console.log('\n🔄 Atualizando instance_id...');
        const { data: updated, error: updateError } = await supabase
          .from('whatsapp_configs')
          .update({ instance_id: instanceId })
          .eq('id', existingConfig.id)
          .select()
          .single();
        
        if (updateError) {
          console.log('❌ Erro ao atualizar:', updateError.message);
        } else {
          console.log('✅ Configuração atualizada:', updated);
        }
      }
    } else {
      // 2. Criar nova configuração
      console.log('\n2️⃣ Criando nova configuração...');
      
      const newConfig = {
        professional_id: professionalId,
        instance_id: instanceId,
        is_active: true,
        auto_confirm: true,
        auto_reminder: true,
        reminder_hours_before: 24,
        confirmation_template: 'Olá {{client_name}}! Confirmamos seu agendamento para {{appointment_date}} às {{appointment_time}}. Aguardamos você!',
        reminder_template: 'Olá {{client_name}}! Lembramos que você tem um agendamento amanhã ({{appointment_date}}) às {{appointment_time}}. Confirme sua presença!',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      const { data: created, error: createError } = await supabase
        .from('whatsapp_configs')
        .insert(newConfig)
        .select()
        .single();
      
      if (createError) {
        console.log('❌ Erro ao criar configuração:', createError.message);
        console.log('Detalhes do erro:', createError);
      } else {
        console.log('✅ Configuração criada com sucesso:', {
          id: created.id,
          instance_id: created.instance_id,
          professional_id: created.professional_id
        });
      }
    }
    
    // 3. Verificar se a configuração está acessível com anon key
    console.log('\n3️⃣ Testando acesso com anon key...');
    const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    const anonClient = createClient(supabaseUrl, anonKey);
    
    const { data: anonTest, error: anonError } = await anonClient
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId);
    
    if (anonError) {
      console.log('❌ Erro no acesso com anon key:', anonError.message);
    } else {
      console.log('✅ Acesso com anon key:', anonTest?.length || 0, 'registros encontrados');
      if (anonTest && anonTest.length > 0) {
        console.log('   Configuração encontrada:', {
          id: anonTest[0].id,
          instance_id: anonTest[0].instance_id,
          is_active: anonTest[0].is_active
        });
      }
    }
    
    // 4. Verificar conexão WhatsApp
    console.log('\n4️⃣ Verificando conexão WhatsApp...');
    const { data: connection, error: connError } = await anonClient
      .from('whatsapp_connection')
      .select('*')
      .eq('instance_name', instanceId)
      .single();
    
    if (connError) {
      console.log('⚠️ Erro ao verificar conexão:', connError.message);
    } else {
      console.log('✅ Conexão encontrada:', {
        instance_name: connection.instance_name,
        status: connection.status,
        phone_connected: connection.phone_connected,
        qr_code: connection.qr_code ? 'Presente' : 'Ausente'
      });
    }
    
    console.log('\n🎉 Processo concluído!');
    
  } catch (error) {
    console.error('❌ Erro durante o processo:', error);
  }
}

// Executar
createWhatsAppConfig().catch(console.error);