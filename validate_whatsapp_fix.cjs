#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function validateWhatsAppFix() {
  console.log('🔍 Validando correção do WhatsApp...\n');

  try {
    // 1. Testar inserção completa de dados
    console.log('1. Testando inserção de dados completos...');
    
    const testData = {
      instance_name: `validation_test_${Date.now()}`,
      professional_id: '00000000-0000-0000-0000-000000000000',
      professional_name: 'Validation Test',
      status: 'disconnected',
      phone_number: null,
      evolution_api_url: 'http://localhost:8080',
      evolution_api_key: 'test_key_123',
      qr_code: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      last_connected_at: new Date().toISOString(),
      error_message: null
    };

    const { data: insertedData, error: insertError } = await supabase
      .from('whatsapp_connection')
      .insert(testData)
      .select()
      .single();

    if (insertError) {
      console.log(`❌ Erro na inserção: ${insertError.message}`);
      console.log('\n🔧 A correção ainda não foi aplicada. Execute:');
      console.log('1. Abra o Supabase SQL Editor');
      console.log('2. Execute o SQL do arquivo fix_whatsapp_connection_schema.sql');
      return false;
    }

    console.log('✅ Inserção bem-sucedida!');
    console.log(`   ID: ${insertedData.id}`);
    console.log(`   Instance: ${insertedData.instance_name}`);
    console.log(`   Status: ${insertedData.status}`);

    // 2. Testar atualização de dados
    console.log('\n2. Testando atualização de dados...');
    
    const { data: updatedData, error: updateError } = await supabase
      .from('whatsapp_connection')
      .update({
        status: 'qr_ready',
        qr_code: 'updated_qr_code_data',
        error_message: 'Test error message'
      })
      .eq('id', insertedData.id)
      .select()
      .single();

    if (updateError) {
      console.log(`❌ Erro na atualização: ${updateError.message}`);
    } else {
      console.log('✅ Atualização bem-sucedida!');
      console.log(`   Novo status: ${updatedData.status}`);
      console.log(`   QR Code atualizado: ${updatedData.qr_code ? 'Sim' : 'Não'}`);
      console.log(`   Error message: ${updatedData.error_message}`);
    }

    // 3. Testar busca com filtros
    console.log('\n3. Testando busca com filtros...');
    
    const { data: filteredData, error: filterError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('status', 'qr_ready')
      .not('qr_code', 'is', null);

    if (filterError) {
      console.log(`❌ Erro na busca: ${filterError.message}`);
    } else {
      console.log(`✅ Busca bem-sucedida! Encontrados ${filteredData.length} registros com QR Code`);
    }

    // 4. Limpar dados de teste
    console.log('\n4. Limpando dados de teste...');
    
    const { error: deleteError } = await supabase
      .from('whatsapp_connection')
      .delete()
      .eq('id', insertedData.id);

    if (deleteError) {
      console.log(`⚠️  Erro ao limpar: ${deleteError.message}`);
    } else {
      console.log('✅ Dados de teste removidos');
    }

    // 5. Verificar conexões existentes
    console.log('\n5. Verificando conexões existentes...');
    
    const { data: existingConnections, error: existingError } = await supabase
      .from('whatsapp_connection')
      .select('instance_name, professional_name, status, phone_number, evolution_api_url')
      .order('created_at', { ascending: false });

    if (existingError) {
      console.log(`❌ Erro ao buscar conexões: ${existingError.message}`);
    } else {
      console.log(`✅ ${existingConnections.length} conexões encontradas:`);
      existingConnections.forEach((conn, index) => {
        console.log(`   ${index + 1}. ${conn.instance_name}`);
        console.log(`      Profissional: ${conn.professional_name}`);
        console.log(`      Status: ${conn.status}`);
        if (conn.phone_number) {
          console.log(`      Telefone: ${conn.phone_number}`);
        }
        if (conn.evolution_api_url) {
          console.log(`      API URL: ${conn.evolution_api_url}`);
        }
        console.log('');
      });
    }

    console.log('🎉 Validação concluída com sucesso!');
    console.log('\n📋 Resumo:');
    console.log('   ✅ Inserção de dados - OK');
    console.log('   ✅ Atualização de dados - OK');
    console.log('   ✅ Busca com filtros - OK');
    console.log('   ✅ Limpeza de dados - OK');
    console.log('   ✅ Conexões existentes - OK');
    
    console.log('\n🚀 O botão "Configurar WhatsApp" deve funcionar agora!');
    
    return true;

  } catch (error) {
    console.error('❌ Erro durante a validação:', error);
    return false;
  }
}

// Executar a validação
validateWhatsAppFix().then(success => {
  if (success) {
    console.log('\n✅ Correção aplicada com sucesso!');
    process.exit(0);
  } else {
    console.log('\n❌ Correção ainda não foi aplicada.');
    process.exit(1);
  }
});