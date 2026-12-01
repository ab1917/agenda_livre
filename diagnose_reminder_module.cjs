/**
 * Script para diagnosticar problemas no módulo de lembretes
 * 
 * Este script verifica:
 * 1. Se a tabela reminder_settings existe
 * 2. Se há configurações de lembrete para o profissional
 * 3. Como whatsapp_configs.reminder_enabled se relaciona com reminder_settings
 * 4. Por que o módulo não consegue ser ativado
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnoseReminderModule() {
  console.log('🔍 Iniciando diagnóstico do módulo de lembretes...');
  console.log('=' .repeat(60));

  try {
    // 1. Verificar se a tabela reminder_settings existe
    console.log('\n1. Verificando se a tabela reminder_settings existe...');
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .eq('table_name', 'reminder_settings');

    if (tablesError) {
      console.error('❌ Erro ao verificar tabelas:', tablesError.message);
    } else if (tables && tables.length > 0) {
      console.log('✅ Tabela reminder_settings existe');
    } else {
      console.log('❌ Tabela reminder_settings NÃO existe');
      console.log('💡 Solução: Execute o script CREATE_REMINDER_TABLES.sql');
    }

    // 2. Verificar profissionais existentes
    console.log('\n2. Verificando profissionais existentes...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, user_id')
      .limit(5);

    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError.message);
      return;
    }

    console.log(`📋 Encontrados ${professionals?.length || 0} profissionais`);
    if (professionals && professionals.length > 0) {
      professionals.forEach(prof => {
        console.log(`   - ${prof.name} (ID: ${prof.id})`);
      });
    }

    // 3. Verificar configurações de WhatsApp
    console.log('\n3. Verificando configurações de WhatsApp...');
    const { data: whatsappConfigs, error: whatsappError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, reminder_enabled, confirmation_enabled, is_active');

    if (whatsappError) {
      console.error('❌ Erro ao buscar configurações WhatsApp:', whatsappError.message);
    } else {
      console.log(`📱 Encontradas ${whatsappConfigs?.length || 0} configurações WhatsApp`);
      whatsappConfigs?.forEach(config => {
        console.log(`   - Prof ID: ${config.professional_id}`);
        console.log(`     Lembretes: ${config.reminder_enabled ? '✅ Ativo' : '❌ Inativo'}`);
        console.log(`     Confirmações: ${config.confirmation_enabled ? '✅ Ativo' : '❌ Inativo'}`);
        console.log(`     WhatsApp Ativo: ${config.is_active ? '✅ Sim' : '❌ Não'}`);
      });
    }

    // 4. Verificar configurações de lembrete (se a tabela existir)
    console.log('\n4. Verificando configurações de lembrete...');
    try {
      const { data: reminderSettings, error: reminderError } = await supabase
        .from('reminder_settings')
        .select('professional_id, is_active, reminder_times, notification_channels');

      if (reminderError) {
        console.log('❌ Tabela reminder_settings não existe ou erro:', reminderError.message);
      } else {
        console.log(`⏰ Encontradas ${reminderSettings?.length || 0} configurações de lembrete`);
        reminderSettings?.forEach(setting => {
          console.log(`   - Prof ID: ${setting.professional_id}`);
          console.log(`     Ativo: ${setting.is_active ? '✅ Sim' : '❌ Não'}`);
          console.log(`     Horários: ${setting.reminder_times?.join(', ') || 'Nenhum'}`);
          console.log(`     Canais: ${setting.notification_channels?.join(', ') || 'Nenhum'}`);
        });
      }
    } catch (error) {
      console.log('❌ Tabela reminder_settings não existe:', error.message);
    }

    // 5. Verificar discrepâncias
    console.log('\n5. Analisando discrepâncias...');
    if (professionals && professionals.length > 0) {
      const professionalId = professionals[0].id;
      
      // Buscar config WhatsApp
      const { data: whatsappConfig } = await supabase
        .from('whatsapp_configs')
        .select('reminder_enabled')
        .eq('professional_id', professionalId)
        .single();

      // Tentar buscar config de lembrete
      let reminderConfig = null;
      try {
        const { data } = await supabase
          .from('reminder_settings')
          .select('is_active')
          .eq('professional_id', professionalId)
          .single();
        reminderConfig = data;
      } catch (error) {
        console.log('   ⚠️ Sem configuração de lembrete para este profissional');
      }

      console.log(`\n📊 Análise para profissional ${professionalId}:`);
      console.log(`   WhatsApp reminder_enabled: ${whatsappConfig?.reminder_enabled ? '✅ true' : '❌ false'}`);
      console.log(`   Reminder settings is_active: ${reminderConfig?.is_active ? '✅ true' : '❌ false ou inexistente'}`);
      
      if (whatsappConfig?.reminder_enabled !== reminderConfig?.is_active) {
        console.log('   ⚠️ DISCREPÂNCIA DETECTADA!');
        console.log('   💡 Os sistemas não estão sincronizados');
      }
    }

    // 6. Recomendações
    console.log('\n6. Recomendações de correção:');
    console.log('=' .repeat(60));
    
    try {
      const { data: reminderTableExists } = await supabase
        .from('reminder_settings')
        .select('id')
        .limit(1);
      
      if (!reminderTableExists) {
        console.log('🔧 1. Execute o script CREATE_REMINDER_TABLES.sql para criar as tabelas necessárias');
      }
    } catch (error) {
      console.log('🔧 1. Execute o script CREATE_REMINDER_TABLES.sql para criar as tabelas necessárias');
    }
    
    console.log('🔧 2. Sincronize os dados entre whatsapp_configs e reminder_settings');
    console.log('🔧 3. Atualize o dashboard para usar reminder_settings.is_active em vez de whatsapp_configs.reminder_enabled');
    console.log('🔧 4. Implemente migração automática de dados existentes');
    
    console.log('\n✅ Diagnóstico concluído!');
    
  } catch (error) {
    console.error('❌ Erro durante o diagnóstico:', error);
  }
}

// Executar diagnóstico
diagnoseReminderModule().catch(console.error);