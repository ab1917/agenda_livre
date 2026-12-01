const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, serviceRoleKey);

const instanceId = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
const professionalId = '7498c2be-af39-4e8b-b087-2a08a15cbb47';

async function fixMissingConfig() {
  console.log(`🔧 Criando configuração para instância: ${instanceId}`);
  
  try {
    // Verificar se o profissional existe
    const { data: professionalData, error: professionalError } = await supabase
      .from('professionals')
      .select('id, name')
      .eq('id', professionalId)
      .single();
    
    if (professionalError) {
      console.log('❌ Erro ao buscar profissional:', professionalError.message);
      return;
    }
    
    console.log('👤 Profissional encontrado:', professionalData);
    
    // Verificar se já existe configuração
    const { data: existingConfig, error: configCheckError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('instance_id', instanceId);
    
    if (configCheckError) {
      console.log('❌ Erro ao verificar configuração existente:', configCheckError.message);
      return;
    }
    
    if (existingConfig && existingConfig.length > 0) {
      console.log('⚠️ Configuração já existe:', existingConfig);
      return;
    }
    
    // Criar nova configuração
    const { data: newConfig, error: createError } = await supabase
      .from('whatsapp_configs')
      .insert({
        professional_id: professionalId,
        instance_id: instanceId,
        is_active: true,
        confirmation_enabled: true,
        reminder_enabled: true
      })
      .select()
      .single();
    
    if (createError) {
      console.log('❌ Erro ao criar configuração:', createError.message);
      return;
    }
    
    console.log('✅ Configuração criada com sucesso:', newConfig);
    
    // Verificar se a configuração foi criada corretamente
    const { data: verifyConfig, error: verifyError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('instance_id', instanceId);
    
    if (verifyError) {
      console.log('❌ Erro ao verificar configuração criada:', verifyError.message);
    } else {
      console.log('🔍 Verificação final - Configurações encontradas:', verifyConfig.length);
      verifyConfig.forEach((config, index) => {
        console.log(`   Config ${index + 1}:`, {
          id: config.id,
          professional_id: config.professional_id,
          instance_id: config.instance_id,
          is_active: config.is_active,
          confirmation_enabled: config.confirmation_enabled,
          reminder_enabled: config.reminder_enabled
        });
      });
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixMissingConfig();