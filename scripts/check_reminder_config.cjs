require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Inicializar cliente Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // Usar service key para garantir acesso

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são necessárias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkReminderConfigs(professionalId) {
  console.log(`🔍 Verificando configurações para o profissional: ${professionalId}`);

  // 1. Verificar whatsapp_configs (Legado/Usado pelo Scheduler)
  const { data: legacyConfig, error: legacyError } = await supabase
    .from('whatsapp_configs')
    .select('*')
    .eq('professional_id', professionalId)
    .single();

  if (legacyError) {
    console.log('❌ Erro ao buscar whatsapp_configs:', legacyError.message);
  } else {
    console.log('\n📱 Configuração WhatsApp (Usada pelo Scheduler):');
    console.log(JSON.stringify(legacyConfig, null, 2));
  }

  // 2. Verificar reminder_settings (Novo/Usado pelo Frontend)
  const { data: newConfig, error: newError } = await supabase
    .from('reminder_settings')
    .select('*')
    .eq('professional_id', professionalId)
    .single();

  if (newError) {
    console.log('❌ Erro ao buscar reminder_settings:', newError.message);
  } else {
    console.log('\n⚙️ Configuração Nova (Usada pelo Frontend):');
    console.log(JSON.stringify(newConfig, null, 2));
  }

  // 3. Comparação
  if (legacyConfig && newConfig) {
    console.log('\n⚖️ Comparação:');
    
    const legacyEnabled = legacyConfig.reminder_enabled;
    const newEnabled = newConfig.is_active && newConfig.notification_channels.includes('whatsapp');
    
    console.log(`Ativo: Legado=${legacyEnabled} vs Novo=${newEnabled} -> ${legacyEnabled === newEnabled ? '✅ Sincronizado' : '❌ DESINCRONIZADO'}`);
    
    // Converter delay hours para minutos para comparar
    const legacyMinutes = (legacyConfig.reminder_delay_hours || 24) * 60;
    const newMinutes = newConfig.reminder_times?.[0] || 1440;
    
    console.log(`Tempo (min): Legado=${legacyMinutes} vs Novo=${newMinutes} -> ${legacyMinutes === newMinutes ? '✅ Sincronizado' : '❌ DESINCRONIZADO'}`);
    
    // Comparar templates (aproximadamente)
    const legacyTemplate = legacyConfig.reminder_template || '';
    const newTemplate = newConfig.whatsapp_template || '';
    
    // Simplificar templates para comparação (remover espaços extras)
    const simpleLegacy = legacyTemplate.replace(/\s+/g, ' ').trim();
    const simpleNew = newTemplate.replace(/\s+/g, ' ').trim();
    
    // Nota: Templates podem ser diferentes devido a mapeamento de variáveis, então apenas mostramos
    console.log(`Template: ${simpleLegacy === simpleNew ? '✅ Idênticos' : '⚠️ Diferentes (pode ser normal devido a mapeamento)'}`);
  }
}

// ID do profissional obtido dos logs anteriores
const PROFESSIONAL_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

checkReminderConfigs(PROFESSIONAL_ID);
