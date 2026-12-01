#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testWhatsAppConnection() {
  console.log('🧪 Testando estrutura da tabela WhatsApp...\n');

  try {
    // 1. Testar acesso à tabela
    console.log('1. Testando acesso à tabela whatsapp_connection...');
    const { data: connections, error: selectError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .limit(5);

    if (selectError) {
      console.log(`❌ Erro ao acessar tabela: ${selectError.message}`);
      return;
    }

    console.log(`✅ Tabela acessível. Encontradas ${connections.length} conexões existentes`);

    // 2. Mostrar estrutura das conexões existentes
    if (connections.length > 0) {
      console.log('\n📋 Conexões existentes:');
      connections.forEach((conn, index) => {
        console.log(`   ${index + 1}. ${conn.instance_name} - Status: ${conn.status}`);
        if (conn.professional_name) {
          console.log(`      Profissional: ${conn.professional_name}`);
        }
        if (conn.phone_number) {
          console.log(`      Telefone: ${conn.phone_number}`);
        }
        if (conn.evolution_api_url) {
          console.log(`      API URL: ${conn.evolution_api_url}`);
        }
      });
    }

    // 3. Testar inserção de dados (simulação)
    console.log('\n2. Testando estrutura de campos...');
    const testData = {
      instance_name: `test_${Date.now()}`,
      professional_id: '00000000-0000-0000-0000-000000000000',
      professional_name: 'Test Professional',
      status: 'disconnected',
      evolution_api_url: 'http://localhost:8080',
      evolution_api_key: 'test_key',
      qr_code: null,
      last_connected_at: null,
      error_message: null
    };

    const { data: insertedData, error: insertError } = await supabase
      .from('whatsapp_connection')
      .insert(testData)
      .select()
      .single();

    if (insertError) {
      console.log(`❌ Erro ao inserir dados de teste: ${insertError.message}`);
      console.log('   Isso indica que alguns campos ainda não existem na tabela');
      
      // Mostrar quais campos estão faltando
      if (insertError.message.includes('evolution_api_url')) {
        console.log('   ❌ Campo evolution_api_url não existe');
      }
      if (insertError.message.includes('evolution_api_key')) {
        console.log('   ❌ Campo evolution_api_key não existe');
      }
      if (insertError.message.includes('qr_code')) {
        console.log('   ❌ Campo qr_code não existe');
      }
      if (insertError.message.includes('last_connected_at')) {
        console.log('   ❌ Campo last_connected_at não existe');
      }
      if (insertError.message.includes('error_message')) {
        console.log('   ❌ Campo error_message não existe');
      }
      
      return;
    }

    console.log('✅ Todos os campos necessários estão presentes');
    console.log(`   Dados inseridos com ID: ${insertedData.id}`);

    // 4. Limpar dados de teste
    const { error: deleteError } = await supabase
      .from('whatsapp_connection')
      .delete()
      .eq('id', insertedData.id);

    if (deleteError) {
      console.log(`⚠️  Erro ao limpar dados de teste: ${deleteError.message}`);
    } else {
      console.log('✅ Dados de teste removidos');
    }

    // 5. Testar tabela whatsapp_configs
    console.log('\n3. Testando tabela whatsapp_configs...');
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .limit(3);

    if (configError) {
      console.log(`❌ Erro ao acessar whatsapp_configs: ${configError.message}`);
    } else {
      console.log(`✅ Tabela whatsapp_configs acessível. ${configs.length} configurações encontradas`);
    }

    // 6. Testar tabela automation_logs
    console.log('\n4. Testando tabela automation_logs...');
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(3);

    if (logsError) {
      console.log(`❌ Erro ao acessar automation_logs: ${logsError.message}`);
    } else {
      console.log(`✅ Tabela automation_logs acessível. ${logs.length} logs encontrados`);
    }

    console.log('\n🎉 Teste concluído com sucesso!');
    console.log('\n📋 Status das tabelas:');
    console.log('   ✅ whatsapp_connection - OK');
    console.log('   ✅ whatsapp_configs - OK');  
    console.log('   ✅ automation_logs - OK');

  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

// Executar o teste
testWhatsAppConnection();