require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configurar cliente Supabase
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Templates padrão
function getDefaultConfirmationTemplate() {
  return `Olá {{client_name}}! 👋

Sua consulta foi agendada com sucesso:
📅 Data: {{appointment_date}}
🕐 Horário: {{appointment_time}}
👨‍⚕️ Profissional: {{professional_name}}

Por favor, confirme sua presença respondendo:
✅ SIM - para confirmar
❌ NÃO - para cancelar

Obrigado!`;
}

function getDefaultReminderTemplate() {
  return `Olá {{client_name}}! 👋

Lembramos que você tem uma consulta agendada:
📅 Data: {{appointment_date}}
🕐 Horário: {{appointment_time}}
👨‍⚕️ Profissional: {{professional_name}}

Nos vemos em breve! 😊`;
}

async function syncMissingConfigs() {
  console.log('🔄 Sincronizando configurações WhatsApp faltantes...\n');
  
  try {
    // Buscar todas as conexões
    const { data: connections, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*');
    
    if (connectionError) {
      console.error('❌ Erro ao buscar conexões:', connectionError);
      return;
    }
    
    // Buscar todas as configurações existentes
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, instance_id');
    
    if (configError) {
      console.error('❌ Erro ao buscar configurações:', configError);
      return;
    }
    
    const existingConfigs = new Set(configs?.map(c => c.instance_id) || []);
    
    console.log(`📊 Encontradas ${connections?.length || 0} conexões e ${configs?.length || 0} configurações`);
    
    // Identificar conexões sem configuração
    const missingConfigs = connections?.filter(conn => 
      !existingConfigs.has(conn.instance_name)
    ) || [];
    
    console.log(`🔍 Encontradas ${missingConfigs.length} configurações faltantes\n`);
    
    if (missingConfigs.length === 0) {
      console.log('✅ Todas as conexões já possuem configurações!');
      return;
    }
    
    // Criar configurações faltantes
    for (const connection of missingConfigs) {
      console.log(`🔧 Criando configuração para: ${connection.professional_id}`);
      console.log(`   Instance: ${connection.instance_name}`);
      console.log(`   Status: ${connection.status}`);
      
      const newConfig = {
        professional_id: connection.professional_id,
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
      
      const { data: created, error: createError } = await supabase
        .from('whatsapp_configs')
        .insert(newConfig)
        .select()
        .single();
      
      if (createError) {
        console.error(`   ❌ Erro ao criar configuração:`, createError.message);
      } else {
        console.log(`   ✅ Configuração criada com sucesso (ID: ${created.id})`);
      }
      
      console.log(''); // Linha em branco
    }
    
    // Verificar resultado final
    console.log('🔍 Verificando resultado final...');
    const { data: finalConfigs } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, instance_id');
    
    const { data: finalConnections } = await supabase
      .from('whatsapp_connection')
      .select('professional_id, instance_name');
    
    const finalConfigInstances = new Set(finalConfigs?.map(c => c.instance_id) || []);
    const finalConnectionInstances = new Set(finalConnections?.map(c => c.instance_name) || []);
    
    const stillMissing = finalConnections?.filter(conn => 
      !finalConfigInstances.has(conn.instance_name)
    ) || [];
    
    console.log(`\n📈 Resultado final:`);
    console.log(`   Configurações: ${finalConfigs?.length || 0}`);
    console.log(`   Conexões: ${finalConnections?.length || 0}`);
    console.log(`   Ainda faltando: ${stillMissing.length}`);
    
    if (stillMissing.length === 0) {
      console.log('\n🎉 Sincronização concluída com sucesso!');
      console.log('✅ Todas as conexões agora possuem configurações correspondentes.');
    } else {
      console.log('\n⚠️ Algumas configurações ainda estão faltando:');
      stillMissing.forEach(conn => {
        console.log(`   - ${conn.professional_id}: ${conn.instance_name}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro durante a sincronização:', error);
  }
}

// Executar sincronização
syncMissingConfigs().then(() => {
  console.log('\n🔚 Sincronização finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});