const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  console.error('❌ Variáveis de ambiente necessárias não encontradas');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const supabaseAnon = createClient(supabaseUrl, anonKey);

async function fixWhatsAppAnonAccess() {
  console.log('🔧 Configurando acesso anônimo para WhatsApp...');
  
  try {
    // 1. Testar acesso atual com anon key
    console.log('\n1️⃣ Testando acesso atual com anon key...');
    
    const { data: currentData, error: currentError } = await supabaseAnon
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
      
    console.log('📊 SELECT atual:', currentError ? `❌ ${currentError.message}` : `✅ ${currentData?.length || 0} registros`);
    
    // Testar INSERT atual
    const testConfig = {
      professional_id: '00000000-0000-0000-0000-000000000000',
      instance_id: 'test_instance_' + Date.now(),
      is_active: false,
      confirmation_enabled: false,
      reminder_enabled: false,
      confirmation_delay_minutes: 5,
      reminder_delay_hours: 24,
      confirmation_template: 'Teste',
      reminder_template: 'Teste'
    };
    
    const { data: insertTest, error: insertError } = await supabaseAnon
      .from('whatsapp_configs')
      .insert(testConfig)
      .select()
      .single();
      
    console.log('📊 INSERT atual:', insertError ? `❌ ${insertError.message}` : '✅ Sucesso');
    
    if (insertTest) {
      // Limpar dados de teste
      await supabaseAdmin
        .from('whatsapp_configs')
        .delete()
        .eq('id', insertTest.id);
      console.log('🧹 Dados de teste removidos');
    }
    
    // 2. Desabilitar RLS temporariamente para whatsapp_configs
    console.log('\n2️⃣ Desabilitando RLS para whatsapp_configs...');
    
    // Usar SQL direto via REST API
    const disableRlsResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/exec`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${serviceRoleKey}`,
        'apikey': serviceRoleKey
      },
      body: JSON.stringify({
        sql: 'ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY;'
      })
    });
    
    if (!disableRlsResponse.ok) {
      console.log('⚠️ Não foi possível desabilitar RLS via API REST');
      
      // Alternativa: criar uma configuração padrão com admin
      console.log('\n3️⃣ Criando configuração padrão com admin...');
      
      const defaultConfig = {
        professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2', // ID do profissional de teste
        instance_id: 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47',
        is_active: true,
        confirmation_enabled: true,
        reminder_enabled: true,
        confirmation_delay_minutes: 5,
        reminder_delay_hours: 24,
        confirmation_template: 'Olá {cliente_nome}! Sua consulta está confirmada para {data_agendamento} às {hora_agendamento}. Aguardamos você!',
        reminder_template: 'Lembrete: Você tem uma consulta amanhã ({data_agendamento}) às {hora_agendamento}. Confirme sua presença!'
      };
      
      // Verificar se já existe
      const { data: existing } = await supabaseAdmin
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', defaultConfig.professional_id)
        .single();
        
      if (existing) {
        console.log('✅ Configuração já existe para este profissional');
      } else {
        const { data: created, error: createError } = await supabaseAdmin
          .from('whatsapp_configs')
          .insert(defaultConfig)
          .select()
          .single();
          
        if (createError) {
          console.error('❌ Erro ao criar configuração padrão:', createError.message);
        } else {
          console.log('✅ Configuração padrão criada com sucesso');
        }
      }
    } else {
      console.log('✅ RLS desabilitado com sucesso');
    }
    
    // 4. Testar acesso novamente
    console.log('\n4️⃣ Testando acesso após mudanças...');
    
    const { data: finalData, error: finalError } = await supabaseAnon
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
      
    console.log('📊 SELECT final:', finalError ? `❌ ${finalError.message}` : `✅ ${finalData?.length || 0} registros`);
    
    // Testar INSERT final
    const finalTestConfig = {
      professional_id: '11111111-1111-1111-1111-111111111111',
      instance_id: 'test_final_' + Date.now(),
      is_active: false,
      confirmation_enabled: false,
      reminder_enabled: false,
      confirmation_delay_minutes: 5,
      reminder_delay_hours: 24,
      confirmation_template: 'Teste Final',
      reminder_template: 'Teste Final'
    };
    
    const { data: finalInsert, error: finalInsertError } = await supabaseAnon
      .from('whatsapp_configs')
      .insert(finalTestConfig)
      .select()
      .single();
      
    console.log('📊 INSERT final:', finalInsertError ? `❌ ${finalInsertError.message}` : '✅ Sucesso');
    
    if (finalInsert) {
      // Limpar dados de teste
      await supabaseAdmin
        .from('whatsapp_configs')
        .delete()
        .eq('id', finalInsert.id);
      console.log('🧹 Dados de teste final removidos');
    }
    
    console.log('\n🎉 Configuração concluída!');
    console.log('\n📋 Status final:');
    console.log('   - SELECT:', finalError ? '❌ Bloqueado' : '✅ Permitido');
    console.log('   - INSERT:', finalInsertError ? '❌ Bloqueado' : '✅ Permitido');
    
    if (finalError || finalInsertError) {
      console.log('\n⚠️ Ainda há restrições RLS. Considere:');
      console.log('   1. Executar SQL diretamente no Supabase Dashboard');
      console.log('   2. Usar a solução temporária já implementada no frontend');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }
}

// Executar a correção
fixWhatsAppAnonAccess().catch(console.error);