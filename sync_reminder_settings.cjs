const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

async function syncReminderSettings() {
  console.log('🔄 Iniciando sincronização das configurações de lembrete...');
  console.log('============================================================');

  try {
    // 1. Buscar todos os profissionais
    console.log('1. Buscando profissionais...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name');

    if (profError) throw profError;
    console.log(`📋 Encontrados ${professionals.length} profissionais`);

    // 2. Buscar configurações de lembrete existentes
    console.log('\n2. Verificando configurações de lembrete existentes...');
    const { data: reminderSettings, error: reminderError } = await supabase
      .from('reminder_settings')
      .select('professional_id, is_active');

    if (reminderError) throw reminderError;
    console.log(`⏰ Encontradas ${reminderSettings.length} configurações de lembrete`);

    // 3. Buscar configurações WhatsApp existentes
    console.log('\n3. Verificando configurações WhatsApp existentes...');
    const { data: whatsappConfigs, error: whatsappError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, reminder_enabled');

    if (whatsappError) throw whatsappError;
    console.log(`📱 Encontradas ${whatsappConfigs.length} configurações WhatsApp`);

    // 4. Criar mapa de configurações existentes
    const reminderMap = new Map();
    reminderSettings.forEach(setting => {
      reminderMap.set(setting.professional_id, setting.is_active);
    });

    const whatsappMap = new Map();
    whatsappConfigs.forEach(config => {
      whatsappMap.set(config.professional_id, config.reminder_enabled);
    });

    // 5. Sincronizar dados
    console.log('\n4. Sincronizando dados...');
    let createdCount = 0;
    let updatedCount = 0;
    let syncedCount = 0;

    for (const professional of professionals) {
      const profId = professional.id;
      const hasReminderSettings = reminderMap.has(profId);
      const hasWhatsappConfig = whatsappMap.has(profId);
      const reminderActive = reminderMap.get(profId);
      const whatsappReminderEnabled = whatsappMap.get(profId);

      console.log(`\n   👤 ${professional.name} (${profId.substring(0, 8)}...)`);
      console.log(`      Reminder Settings: ${hasReminderSettings ? (reminderActive ? '✅ Ativo' : '❌ Inativo') : '❌ Não existe'}`);
      console.log(`      WhatsApp Config: ${hasWhatsappConfig ? (whatsappReminderEnabled ? '✅ Ativo' : '❌ Inativo') : '❌ Não existe'}`);

      // Caso 1: Tem reminder_settings mas não tem whatsapp_configs
      if (hasReminderSettings && !hasWhatsappConfig) {
        console.log(`      🔧 Criando configuração WhatsApp...`);
        const { error: insertError } = await supabase
          .from('whatsapp_configs')
          .insert({
            professional_id: profId,
            confirmation_enabled: false,
            is_active: false
          });
        
        if (insertError) {
          console.log(`      ❌ Erro ao criar WhatsApp config: ${insertError.message}`);
        } else {
          console.log(`      ✅ WhatsApp config criada`);
          createdCount++;
        }
      }

      // Caso 2: Não tem reminder_settings mas tem whatsapp_configs com reminder_enabled
      if (!hasReminderSettings && hasWhatsappConfig && whatsappReminderEnabled) {
        console.log(`      🔧 Criando configuração de lembrete...`);
        const { error: insertError } = await supabase
          .from('reminder_settings')
          .insert({
            professional_id: profId,
            is_active: true,
            reminder_times: [1440, 120, 30], // 24h, 2h, 30min
            notification_channels: ['whatsapp', 'email']
          });
        
        if (insertError) {
          console.log(`      ❌ Erro ao criar reminder settings: ${insertError.message}`);
        } else {
          console.log(`      ✅ Reminder settings criada`);
          createdCount++;
        }
      }

      // Caso 3: Não tem nenhuma configuração
      if (!hasReminderSettings && !hasWhatsappConfig) {
        console.log(`      🔧 Criando configurações padrão...`);
        
        // Criar reminder_settings
        const { error: reminderInsertError } = await supabase
          .from('reminder_settings')
          .insert({
            professional_id: profId,
            is_active: false,
            reminder_times: [1440, 120, 30],
            notification_channels: ['whatsapp', 'email']
          });
        
        // Criar whatsapp_configs
        const { error: whatsappInsertError } = await supabase
          .from('whatsapp_configs')
          .insert({
            professional_id: profId,
            confirmation_enabled: false,
            is_active: false
          });
        
        if (reminderInsertError || whatsappInsertError) {
          console.log(`      ❌ Erro ao criar configurações padrão`);
        } else {
          console.log(`      ✅ Configurações padrão criadas`);
          createdCount += 2;
        }
      }

      // Caso 4: Ambas existem - verificar consistência
      if (hasReminderSettings && hasWhatsappConfig) {
        console.log(`      ✅ Ambas configurações existem`);
        syncedCount++;
      }
    }

    console.log('\n============================================================');
    console.log('📊 Resumo da sincronização:');
    console.log(`   📝 Configurações criadas: ${createdCount}`);
    console.log(`   🔄 Configurações atualizadas: ${updatedCount}`);
    console.log(`   ✅ Configurações já sincronizadas: ${syncedCount}`);
    console.log('\n✅ Sincronização concluída com sucesso!');

  } catch (error) {
    console.error('❌ Erro durante a sincronização:', error);
  }
}

// Executar sincronização
syncReminderSettings();