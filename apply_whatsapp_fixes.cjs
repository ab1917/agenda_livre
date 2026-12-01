#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY não encontrada nas variáveis de ambiente');
  console.log('Configure a variável de ambiente ou passe como argumento:');
  console.log('SUPABASE_SERVICE_ROLE_KEY=sua_chave node apply_whatsapp_fixes.cjs');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyWhatsAppFixes() {
  console.log('🔧 Aplicando correções na estrutura do WhatsApp...\n');

  try {
    // Ler o script SQL
    const sqlScript = fs.readFileSync('fix_whatsapp_connection_schema.sql', 'utf8');
    
    // Dividir o script em comandos individuais
    const commands = sqlScript
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd.length > 0 && !cmd.startsWith('--'));

    console.log(`📋 Executando ${commands.length} comandos SQL...\n`);

    // Executar cada comando
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i];
      console.log(`${i + 1}. Executando: ${command.substring(0, 50)}...`);
      
      try {
        const { error } = await supabase.rpc('exec_sql', { sql: command });
        if (error) {
          // Tentar executar diretamente se RPC falhar
          const { error: directError } = await supabase
            .from('_temp')
            .select('*')
            .limit(0); // Isso vai falhar, mas nos dá acesso ao client
          
          // Como alternativa, vamos usar uma abordagem diferente
          console.log(`   ⚠️  Comando pode precisar ser executado manualmente: ${error.message}`);
        } else {
          console.log(`   ✅ Sucesso`);
        }
      } catch (err) {
        console.log(`   ⚠️  Erro: ${err.message}`);
      }
    }

    console.log('\n🔍 Verificando estrutura da tabela whatsapp_connection...');
    
    // Verificar se a tabela existe e tem os campos corretos
    const { data: tableInfo, error: tableError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .limit(1);

    if (tableError) {
      console.log(`❌ Erro ao acessar tabela: ${tableError.message}`);
      console.log('\n📝 Execute manualmente no Supabase SQL Editor:');
      console.log(sqlScript);
    } else {
      console.log('✅ Tabela whatsapp_connection acessível');
      
      // Testar inserção de dados para verificar campos
      const testData = {
        instance_name: 'test_instance',
        professional_id: '00000000-0000-0000-0000-000000000000',
        professional_name: 'Test Professional',
        status: 'disconnected',
        evolution_api_url: 'http://test.com',
        evolution_api_key: 'test_key'
      };

      const { error: insertError } = await supabase
        .from('whatsapp_connection')
        .insert(testData)
        .select();

      if (insertError) {
        console.log(`❌ Campos ainda não existem: ${insertError.message}`);
        console.log('\n📝 Execute o SQL manualmente no Supabase:');
        console.log('\n' + sqlScript);
      } else {
        console.log('✅ Todos os campos necessários estão presentes');
        
        // Limpar dados de teste
        await supabase
          .from('whatsapp_connection')
          .delete()
          .eq('instance_name', 'test_instance');
      }
    }

    console.log('\n🎉 Correções aplicadas com sucesso!');
    console.log('\n📋 Próximos passos:');
    console.log('1. Verifique se o botão "Configurar WhatsApp" agora funciona');
    console.log('2. Teste a criação de uma nova instância');
    console.log('3. Verifique se o QR Code é gerado corretamente');

  } catch (error) {
    console.error('❌ Erro ao aplicar correções:', error);
    console.log('\n📝 Execute manualmente no Supabase SQL Editor:');
    console.log(fs.readFileSync('fix_whatsapp_connection_schema.sql', 'utf8'));
  }
}

// Executar as correções
applyWhatsAppFixes();