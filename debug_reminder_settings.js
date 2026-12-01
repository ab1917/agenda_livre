/**
 * Script de debug para testar a persistência das configurações de lembrete
 * 
 * Este script simula o fluxo completo de criação e atualização de configurações
 * para identificar onde está o problema de persistência.
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase (substitua pelas suas credenciais)
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'your-supabase-url';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your-supabase-key';

const supabase = createClient(supabaseUrl, supabaseKey);

// ID de teste do profissional (substitua por um ID real)
const TEST_PROFESSIONAL_ID = 'test-professional-id';

async function debugReminderSettings() {
  console.log('🔍 Iniciando debug das configurações de lembrete...');
  console.log('📋 Professional ID:', TEST_PROFESSIONAL_ID);
  
  try {
    // 1. Verificar se existem configurações
    console.log('\n1️⃣ Verificando configurações existentes...');
    const { data: existing, error: existingError } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .single();
    
    if (existingError && existingError.code !== 'PGRST116') {
      console.error('❌ Erro ao buscar configurações:', existingError);
      return;
    }
    
    if (existing) {
      console.log('✅ Configurações existentes encontradas:', existing);
    } else {
      console.log('ℹ️ Nenhuma configuração encontrada');
    }
    
    // 2. Criar configurações padrão se não existir
    if (!existing) {
      console.log('\n2️⃣ Criando configurações padrão...');
      const defaultSettings = {
        professional_id: TEST_PROFESSIONAL_ID,
        is_active: true,
        reminder_times: [1440, 120, 30], // 24h, 2h, 30min
        notification_channels: ['whatsapp', 'email'],
        whatsapp_template: 'Olá {clientName}! Lembrete do seu agendamento em {appointmentDate} às {appointmentTime}.',
        email_template: 'Olá {clientName}, este é um lembrete do seu agendamento.',
        sms_template: 'Lembrete: {appointmentDate} às {appointmentTime}',
        auto_cancel_hours: 2
      };
      
      const { data: created, error: createError } = await supabase
        .from('reminder_settings')
        .insert(defaultSettings)
        .select()
        .single();
      
      if (createError) {
        console.error('❌ Erro ao criar configurações:', createError);
        return;
      }
      
      console.log('✅ Configurações criadas:', created);
    }
    
    // 3. Testar atualização
    console.log('\n3️⃣ Testando atualização...');
    const updateData = {
      reminder_times: [60, 30, 15], // 1h, 30min, 15min
      whatsapp_template: 'Template atualizado: {clientName} - {appointmentDate}',
      updated_at: new Date().toISOString()
    };
    
    const { data: updated, error: updateError } = await supabase
      .from('reminder_settings')
      .update(updateData)
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .select()
      .single();
    
    if (updateError) {
      console.error('❌ Erro ao atualizar configurações:', updateError);
      return;
    }
    
    console.log('✅ Configurações atualizadas:', updated);
    
    // 4. Verificar se a atualização persistiu
    console.log('\n4️⃣ Verificando persistência...');
    const { data: verified, error: verifyError } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .single();
    
    if (verifyError) {
      console.error('❌ Erro ao verificar configurações:', verifyError);
      return;
    }
    
    console.log('✅ Configurações verificadas:', verified);
    
    // 5. Comparar dados
    console.log('\n5️⃣ Comparando dados...');
    const timesMatch = JSON.stringify(verified.reminder_times) === JSON.stringify(updateData.reminder_times);
    const templateMatch = verified.whatsapp_template === updateData.whatsapp_template;
    
    console.log('📊 Resultados da comparação:');
    console.log('  - Tempos de lembrete:', timesMatch ? '✅ OK' : '❌ DIFERENTE');
    console.log('  - Template WhatsApp:', templateMatch ? '✅ OK' : '❌ DIFERENTE');
    
    if (timesMatch && templateMatch) {
      console.log('\n🎉 SUCESSO: Todas as atualizações foram persistidas corretamente!');
    } else {
      console.log('\n⚠️ PROBLEMA: Algumas atualizações não foram persistidas!');
      console.log('Esperado:', updateData);
      console.log('Atual:', {
        reminder_times: verified.reminder_times,
        whatsapp_template: verified.whatsapp_template
      });
    }
    
    // 6. Testar UPSERT
    console.log('\n6️⃣ Testando UPSERT...');
    const upsertData = {
      professional_id: TEST_PROFESSIONAL_ID,
      is_active: false,
      reminder_times: [720, 60], // 12h, 1h
      notification_channels: ['email'],
      whatsapp_template: 'Template via UPSERT: {clientName}',
      email_template: 'Email via UPSERT: {clientName}',
      sms_template: 'SMS via UPSERT',
      auto_cancel_hours: 4,
      updated_at: new Date().toISOString()
    };
    
    const { data: upserted, error: upsertError } = await supabase
      .from('reminder_settings')
      .upsert(upsertData, { 
        onConflict: 'professional_id',
        ignoreDuplicates: false 
      })
      .select()
      .single();
    
    if (upsertError) {
      console.error('❌ Erro no UPSERT:', upsertError);
      return;
    }
    
    console.log('✅ UPSERT realizado:', upserted);
    
    // 7. Verificar UPSERT
    console.log('\n7️⃣ Verificando UPSERT...');
    const { data: finalCheck, error: finalError } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .single();
    
    if (finalError) {
      console.error('❌ Erro na verificação final:', finalError);
      return;
    }
    
    console.log('✅ Estado final:', finalCheck);
    
    const upsertMatch = (
      finalCheck.is_active === upsertData.is_active &&
      JSON.stringify(finalCheck.reminder_times) === JSON.stringify(upsertData.reminder_times) &&
      finalCheck.whatsapp_template === upsertData.whatsapp_template
    );
    
    console.log('📊 UPSERT persistiu:', upsertMatch ? '✅ SIM' : '❌ NÃO');
    
  } catch (error) {
    console.error('💥 Erro geral:', error);
  }
}

// Executar o debug
if (require.main === module) {
  debugReminderSettings().then(() => {
    console.log('\n🏁 Debug concluído!');
    process.exit(0);
  }).catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });
}

module.exports = { debugReminderSettings };