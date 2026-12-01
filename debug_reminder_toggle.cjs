/**
 * Script de debug para verificar problema de persistência
 * dos lembretes após ativação/desativação
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

// ID do profissional com problema
const PROFESSIONAL_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

async function debugReminderToggle() {
  console.log('🔍 Iniciando debug do toggle de lembretes...');
  console.log('👤 Profissional ID:', PROFESSIONAL_ID);
  console.log('\n' + '='.repeat(50));

  try {
    // 1. Verificar estado atual
    console.log('\n1️⃣ Verificando estado atual...');
    const { data: currentSettings, error: currentError } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .single();

    if (currentError) {
      if (currentError.code === 'PGRST116') {
        console.log('❌ Nenhuma configuração encontrada');
        
        // Criar configuração padrão
        console.log('\n🔧 Criando configuração padrão...');
        const { data: newSettings, error: createError } = await supabase
          .from('reminder_settings')
          .insert({
            professional_id: PROFESSIONAL_ID,
            is_active: true,
            reminder_times: [1440, 120, 30],
            notification_channels: ['whatsapp', 'email'],
            whatsapp_template: 'Olá {clientName}! Lembrete do seu agendamento em {appointmentDate} às {appointmentTime}.',
            email_template: 'Olá {clientName}, este é um lembrete do seu agendamento.',
            sms_template: 'Lembrete: {appointmentDate} às {appointmentTime}',
            auto_cancel_hours: 2
          })
          .select()
          .single();

        if (createError) {
          console.error('❌ Erro ao criar configuração:', createError);
          return;
        }

        console.log('✅ Configuração criada:', newSettings);
        return;
      } else {
        console.error('❌ Erro ao buscar configuração:', currentError);
        return;
      }
    }

    console.log('✅ Configuração atual encontrada:');
    console.log('   - ID:', currentSettings.id);
    console.log('   - Ativo:', currentSettings.is_active);
    console.log('   - Criado em:', currentSettings.created_at);
    console.log('   - Atualizado em:', currentSettings.updated_at);

    // 2. Testar toggle para ATIVO
    console.log('\n2️⃣ Testando ativação...');
    const { data: activatedSettings, error: activateError } = await supabase
      .from('reminder_settings')
      .upsert({
        professional_id: PROFESSIONAL_ID,
        is_active: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'professional_id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (activateError) {
      console.error('❌ Erro ao ativar:', activateError);
    } else {
      console.log('✅ Ativação bem-sucedida:');
      console.log('   - Ativo:', activatedSettings.is_active);
      console.log('   - Atualizado em:', activatedSettings.updated_at);
    }

    // 3. Verificar se persistiu
    console.log('\n3️⃣ Verificando persistência após ativação...');
    await new Promise(resolve => setTimeout(resolve, 1000)); // Aguardar 1 segundo
    
    const { data: checkActive, error: checkActiveError } = await supabase
      .from('reminder_settings')
      .select('is_active, updated_at')
      .eq('professional_id', PROFESSIONAL_ID)
      .single();

    if (checkActiveError) {
      console.error('❌ Erro ao verificar persistência:', checkActiveError);
    } else {
      console.log('✅ Estado após ativação:');
      console.log('   - Ativo:', checkActive.is_active);
      console.log('   - Atualizado em:', checkActive.updated_at);
    }

    // 4. Testar toggle para INATIVO
    console.log('\n4️⃣ Testando desativação...');
    const { data: deactivatedSettings, error: deactivateError } = await supabase
      .from('reminder_settings')
      .upsert({
        professional_id: PROFESSIONAL_ID,
        is_active: false,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'professional_id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (deactivateError) {
      console.error('❌ Erro ao desativar:', deactivateError);
    } else {
      console.log('✅ Desativação bem-sucedida:');
      console.log('   - Ativo:', deactivatedSettings.is_active);
      console.log('   - Atualizado em:', deactivatedSettings.updated_at);
    }

    // 5. Verificar se persistiu
    console.log('\n5️⃣ Verificando persistência após desativação...');
    await new Promise(resolve => setTimeout(resolve, 1000)); // Aguardar 1 segundo
    
    const { data: checkInactive, error: checkInactiveError } = await supabase
      .from('reminder_settings')
      .select('is_active, updated_at')
      .eq('professional_id', PROFESSIONAL_ID)
      .single();

    if (checkInactiveError) {
      console.error('❌ Erro ao verificar persistência:', checkInactiveError);
    } else {
      console.log('✅ Estado após desativação:');
      console.log('   - Ativo:', checkInactive.is_active);
      console.log('   - Atualizado em:', checkInactive.updated_at);
    }

    // 6. Testar novamente ativação
    console.log('\n6️⃣ Testando ativação novamente...');
    const { data: reactivatedSettings, error: reactivateError } = await supabase
      .from('reminder_settings')
      .upsert({
        professional_id: PROFESSIONAL_ID,
        is_active: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'professional_id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (reactivateError) {
      console.error('❌ Erro ao reativar:', reactivateError);
    } else {
      console.log('✅ Reativação bem-sucedida:');
      console.log('   - Ativo:', reactivatedSettings.is_active);
      console.log('   - Atualizado em:', reactivatedSettings.updated_at);
    }

    // 7. Verificar estado final
    console.log('\n7️⃣ Verificando estado final...');
    await new Promise(resolve => setTimeout(resolve, 1000)); // Aguardar 1 segundo
    
    const { data: finalState, error: finalError } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .single();

    if (finalError) {
      console.error('❌ Erro ao verificar estado final:', finalError);
    } else {
      console.log('✅ Estado final:');
      console.log('   - ID:', finalState.id);
      console.log('   - Ativo:', finalState.is_active);
      console.log('   - Criado em:', finalState.created_at);
      console.log('   - Atualizado em:', finalState.updated_at);
      console.log('   - Tempos:', finalState.reminder_times);
      console.log('   - Canais:', finalState.notification_channels);
    }

    console.log('\n' + '='.repeat(50));
    console.log('🎯 Debug concluído!');
    
    if (finalState.is_active) {
      console.log('✅ RESULTADO: Lembretes estão ATIVADOS');
    } else {
      console.log('❌ RESULTADO: Lembretes estão DESATIVADOS');
    }

  } catch (error) {
    console.error('💥 Erro geral no debug:', error);
  }
}

// Executar debug
debugReminderToggle().then(() => {
  console.log('\n🏁 Script finalizado');
  process.exit(0);
}).catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});