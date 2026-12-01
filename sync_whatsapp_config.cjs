const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// ID do profissional (substitua pelo ID correto)
const PROFESSIONAL_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

// Templates padrão
const getDefaultConfirmationTemplate = () => {
  return `Olá {clientName}! 👋

Seu agendamento foi confirmado com sucesso!

📅 Data: {date}
⏰ Horário: {time}
👨‍⚕️ Profissional: {professionalName}
🔧 Serviço: {serviceName}

📱 Código de confirmação: {confirmationCode}

Em caso de dúvidas, entre em contato conosco.

Obrigado! 😊`;
};

const getDefaultReminderTemplate = () => {
  return `Olá {clientName}! 👋

Lembramos que você tem um agendamento amanhã:

📅 Data: {date}
⏰ Horário: {time}
👨‍⚕️ Profissional: {professionalName}
🔧 Serviço: {serviceName}

Por favor, confirme sua presença ou entre em contato em caso de cancelamento.

Obrigado! 😊`;
};

async function syncWhatsAppConfig() {
  console.log('🔄 Sincronizando configuração do WhatsApp...');
  console.log(`📋 Profissional ID: ${PROFESSIONAL_ID}`);
  console.log('============================================================\n');

  try {
    // 1. Verificar se o profissional existe
    console.log('1️⃣ Verificando profissional...');
    const { data: professionalData, error: professionalError } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', PROFESSIONAL_ID)
      .single();

    if (professionalError || !professionalData) {
      console.log('❌ Profissional não encontrado');
      return;
    }

    console.log('✅ Profissional encontrado:');
    console.log(`   Nome: ${professionalData.name}`);
    console.log(`   Evolution Instance ID: ${professionalData.evolution_instance_id || 'Não definido'}`);

    // 2. Verificar se já existe configuração
    console.log('\n2️⃣ Verificando configuração existente...');
    const { data: existingConfig, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .single();

    if (existingConfig) {
      console.log('✅ Configuração já existe:');
      console.log(`   Instance ID: ${existingConfig.instance_id}`);
      console.log(`   Ativa: ${existingConfig.is_active}`);
      console.log(`   Telefone: ${existingConfig.phone_number || 'Não definido'}`);
      return;
    }

    // 3. Verificar conexão WhatsApp
    console.log('\n3️⃣ Verificando conexão WhatsApp...');
    const { data: connectionData, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .order('created_at', { ascending: false })
      .limit(1);

    if (connectionError || !connectionData || connectionData.length === 0) {
      console.log('⚠️ Nenhuma conexão WhatsApp encontrada');
      return;
    }

    const connection = connectionData[0];
    console.log('✅ Conexão encontrada:');
    console.log(`   Instance Name: ${connection.instance_name}`);
    console.log(`   Status: ${connection.status}`);
    console.log(`   Telefone: ${connection.phone_number || 'Não definido'}`);

    // 4. Criar configuração
    console.log('\n4️⃣ Criando configuração WhatsApp...');
    const newConfig = {
      professional_id: PROFESSIONAL_ID,
      instance_id: connection.instance_name,
      phone_number: connection.phone_number,
      is_active: connection.status === 'connected',
      confirmation_enabled: true,
      reminder_enabled: true,
      confirmation_delay_minutes: 5,
      reminder_delay_hours: 24,
      confirmation_template: getDefaultConfirmationTemplate(),
      reminder_template: getDefaultReminderTemplate(),
      webhook_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data: createdConfig, error: createError } = await supabase
      .from('whatsapp_configs')
      .insert([newConfig])
      .select()
      .single();

    if (createError) {
      console.error('❌ Erro ao criar configuração:', createError);
      return;
    }

    console.log('✅ Configuração criada com sucesso!');
    console.log(`   ID: ${createdConfig.id}`);
    console.log(`   Instance ID: ${createdConfig.instance_id}`);
    console.log(`   Ativa: ${createdConfig.is_active}`);
    console.log(`   Confirmação habilitada: ${createdConfig.confirmation_enabled}`);
    console.log(`   Lembrete habilitado: ${createdConfig.reminder_enabled}`);

    console.log('\n🎉 Sincronização concluída! Agora os botões de gerenciamento devem aparecer na interface.');

  } catch (error) {
    console.error('❌ Erro durante a sincronização:', error);
  }
}

// Executar sincronização
syncWhatsAppConfig().then(() => {
  console.log('\n🔚 Sincronização finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});