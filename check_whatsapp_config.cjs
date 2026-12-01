/**
 * Script para verificar configurações do WhatsApp para o profissional específico
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

// ID do profissional para verificar
const PROFESSIONAL_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

async function checkWhatsAppConfig() {
  console.log('🔍 Verificando configurações do WhatsApp...');
  console.log(`📋 Profissional ID: ${PROFESSIONAL_ID}`);
  console.log('=' .repeat(60));

  try {
    // 1. Verificar se o profissional tem evolution_instance_id
    console.log('\n1️⃣ Verificando evolution_instance_id do profissional...');
    const { data: professionalData, error: professionalError } = await supabase
      .from('professionals')
      .select('id, name, evolution_instance_id')
      .eq('id', PROFESSIONAL_ID)
      .single();

    if (professionalError) {
      console.error('❌ Erro ao buscar profissional:', professionalError);
      return;
    }

    if (professionalData) {
      console.log('✅ Profissional encontrado:');
      console.log(`   ID: ${professionalData.id}`);
      console.log(`   Nome: ${professionalData.name}`);
      console.log(`   Evolution Instance ID: ${professionalData.evolution_instance_id || 'Não definido'}`);
      
      // 2. Verificar configurações na tabela whatsapp_configs
      console.log('\n2️⃣ Verificando tabela whatsapp_configs...');
      const { data: configData, error: configError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', PROFESSIONAL_ID);

      if (configError) {
        console.error('❌ Erro ao buscar configurações WhatsApp:', configError);
      } else if (configData && configData.length > 0) {
        console.log(`✅ ${configData.length} configuração(ões) encontrada(s):`);
        configData.forEach((config, index) => {
          console.log(`   Configuração ${index + 1}:`);
          console.log(`     ID: ${config.id}`);
          console.log(`     Professional ID: ${config.professional_id}`);
          console.log(`     Evolution Instance ID: ${config.evolution_instance_id || 'Não definido'}`);
          console.log(`     Phone Number: ${config.phone_number || 'Não definido'}`);
          console.log(`     Is Active: ${config.is_active}`);
          console.log(`     Auto Confirm: ${config.auto_confirm_enabled}`);
          console.log(`     Reminders: ${config.reminders_enabled}`);
          console.log(`     Created At: ${config.created_at}`);
          console.log(`     Updated At: ${config.updated_at}`);
          console.log('');
        });
      } else {
        console.log('⚠️ Nenhuma configuração WhatsApp encontrada para este profissional');
      }

      // 3. Verificar conexões na tabela whatsapp_connection
      console.log('\n3️⃣ Verificando tabela whatsapp_connection...');
      const { data: connectionData, error: connectionError } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('professional_id', PROFESSIONAL_ID);

      if (connectionError) {
        console.error('❌ Erro ao buscar conexões WhatsApp:', connectionError);
      } else if (connectionData && connectionData.length > 0) {
        console.log(`✅ ${connectionData.length} conexão(ões) encontrada(s):`);
        connectionData.forEach((connection, index) => {
          console.log(`   Conexão ${index + 1}:`);
          console.log(`     ID: ${connection.id}`);
          console.log(`     Instance Name: ${connection.instance_name}`);
          console.log(`     Professional ID: ${connection.professional_id}`);
          console.log(`     Professional Name: ${connection.professional_name}`);
          console.log(`     Phone Number: ${connection.phone_number || 'Não definido'}`);
          console.log(`     Status: ${connection.status}`);
          console.log(`     QR Code: ${connection.qr_code ? 'Presente' : 'Ausente'}`);
          console.log(`     Created At: ${connection.created_at}`);
          console.log(`     Updated At: ${connection.updated_at}`);
          console.log('');
        });
      } else {
        console.log('⚠️ Nenhuma conexão WhatsApp encontrada para este profissional');
      }

      // 4. Gerar nome de instância esperado
      const expectedInstanceName = `prof_${PROFESSIONAL_ID.replace(/-/g, '_')}`;
      console.log('\n4️⃣ Informações adicionais:');
      console.log(`   Nome de instância esperado: ${expectedInstanceName}`);
      
      if (professionalData.evolution_instance_id) {
        console.log(`   Nome de instância atual: ${professionalData.evolution_instance_id}`);
        console.log(`   Instâncias coincidem: ${professionalData.evolution_instance_id === expectedInstanceName ? 'Sim' : 'Não'}`);
      }

    } else {
      console.log('❌ Profissional não encontrado');
    }

  } catch (error) {
    console.error('❌ Erro durante a verificação:', error);
  }
}

// Executar verificação
checkWhatsAppConfig().then(() => {
  console.log('\n🔚 Verificação finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});