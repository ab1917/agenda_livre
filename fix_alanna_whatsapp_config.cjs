const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixAlannaWhatsAppConfig() {
  console.log('🔧 Corrigindo configuração WhatsApp da Alanna...');

  const professionalId = '9aadf839-fbc8-4805-8774-5df8a007e9b7'; // Alanna Sampaio

  try {
    // 1. Verificar configuração atual
    console.log('1️⃣ Verificando configuração atual...');
    
    const { data: currentConfig, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .maybeSingle();

    if (configError) {
      console.log('❌ Erro ao buscar configuração:', configError.message);
      return;
    }

    if (!currentConfig) {
      console.log('❌ Nenhuma configuração encontrada');
      return;
    }

    console.log('📋 Configuração atual:');
    console.log(`   ID: ${currentConfig.id}`);
    console.log(`   Confirmação habilitada: ${currentConfig.confirmation_enabled}`);
    console.log(`   Ativo: ${currentConfig.is_active}`);
    console.log(`   Criado: ${currentConfig.created_at}`);

    // 2. O problema pode ser que is_active está false
    if (!currentConfig.is_active) {
      console.log('\n2️⃣ Ativando configuração WhatsApp...');
      
      const { data: updatedConfig, error: updateError } = await supabase
        .from('whatsapp_configs')
        .update({ 
          is_active: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentConfig.id)
        .select()
        .single();

      if (updateError) {
        console.log('❌ Erro ao ativar configuração:', updateError.message);
      } else {
        console.log('✅ Configuração ativada com sucesso!');
        console.log(`   Ativo: ${updatedConfig.is_active}`);
      }
    } else {
      console.log('✅ Configuração já está ativa');
    }

    // 3. Verificar se precisa sincronizar com tabela pública
    console.log('\n3️⃣ Verificando tabela pública...');
    
    const { data: publicConfig, error: publicError } = await supabase
      .from('public_whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .maybeSingle();

    if (publicError) {
      console.log('❌ Erro ao acessar tabela pública:', publicError.message);
    } else if (!publicConfig) {
      console.log('⚠️ Configuração não encontrada na tabela pública');
      
      // Inserir na tabela pública
      const { data: insertedConfig, error: insertError } = await supabase
        .from('public_whatsapp_configs')
        .insert({
          professional_id: professionalId,
          confirmation_enabled: currentConfig.confirmation_enabled,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (insertError) {
        console.log('❌ Erro ao inserir na tabela pública:', insertError.message);
      } else {
        console.log('✅ Configuração inserida na tabela pública!');
      }
    } else {
      console.log('✅ Configuração encontrada na tabela pública');
      
      // Atualizar se necessário
      if (!publicConfig.is_active) {
        const { error: updatePublicError } = await supabase
          .from('public_whatsapp_configs')
          .update({ 
            is_active: true,
            confirmation_enabled: currentConfig.confirmation_enabled,
            updated_at: new Date().toISOString()
          })
          .eq('professional_id', professionalId);

        if (updatePublicError) {
          console.log('❌ Erro ao atualizar tabela pública:', updatePublicError.message);
        } else {
          console.log('✅ Tabela pública atualizada!');
        }
      }
    }

    // 4. Verificar conexão pública
    console.log('\n4️⃣ Verificando conexão pública...');
    
    const { data: publicConnection, error: publicConnError } = await supabase
      .from('public_whatsapp_connections')
      .select('*')
      .eq('professional_id', professionalId)
      .maybeSingle();

    if (publicConnError) {
      console.log('❌ Erro ao acessar conexão pública:', publicConnError.message);
    } else if (!publicConnection) {
      console.log('⚠️ Conexão não encontrada na tabela pública');
      
      // Buscar conexão principal
      const { data: mainConnection, error: mainConnError } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('professional_id', professionalId)
        .maybeSingle();

      if (!mainConnError && mainConnection) {
        // Inserir na tabela pública
        const { error: insertConnError } = await supabase
          .from('public_whatsapp_connections')
          .insert({
            professional_id: professionalId,
            status: mainConnection.status,
            instance_name: mainConnection.instance_name,
            created_at: mainConnection.created_at,
            updated_at: new Date().toISOString()
          });

        if (insertConnError) {
          console.log('❌ Erro ao inserir conexão pública:', insertConnError.message);
        } else {
          console.log('✅ Conexão inserida na tabela pública!');
        }
      }
    } else {
      console.log('✅ Conexão encontrada na tabela pública');
      console.log(`   Status: ${publicConnection.status}`);
    }

    // 5. Teste final
    console.log('\n5️⃣ Teste final com acesso anônimo...');
    
    const anonSupabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY
    );

    // Testar acesso às tabelas públicas
    const { data: testPublicConn, error: testConnError } = await anonSupabase
      .from('public_whatsapp_connections')
      .select('status')
      .eq('professional_id', professionalId)
      .maybeSingle();

    const { data: testPublicConfig, error: testConfigError } = await anonSupabase
      .from('public_whatsapp_configs')
      .select('is_active, confirmation_enabled')
      .eq('professional_id', professionalId)
      .maybeSingle();

    console.log('📊 Resultado do teste anônimo:');
    console.log(`   Conexão: ${testConnError ? '❌ Erro' : '✅ OK'} - Status: ${testPublicConn?.status || 'N/A'}`);
    console.log(`   Configuração: ${testConfigError ? '❌ Erro' : '✅ OK'} - Ativo: ${testPublicConfig?.is_active || 'N/A'}`);

    // 6. Resumo final
    console.log('\n📋 RESUMO:');
    console.log('='.repeat(50));
    
    const hasActiveConfig = testPublicConfig && testPublicConfig.is_active;
    const hasConnection = testPublicConn && testPublicConn.status === 'connected';

    console.log(`👤 Profissional: Alanna Sampaio`);
    console.log(`⚙️ Configuração ativa: ${hasActiveConfig ? '✅ Sim' : '❌ Não'}`);
    console.log(`📱 Conexão ativa: ${hasConnection ? '✅ Sim' : '❌ Não'}`);

    if (hasActiveConfig && hasConnection) {
      console.log('\n🎉 WhatsApp está configurado e ativo!');
      console.log('🔄 Teste a página pública: https://agendalivre.ab7digital.com.br/agenda/StudioAlannaSampaio');
    } else {
      console.log('\n⚠️ Ainda há problemas na configuração');
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixAlannaWhatsAppConfig();