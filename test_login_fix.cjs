/**
 * Script para testar se os problemas de login foram resolvidos
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, anonKey);

// IDs dos erros reportados
const PROFESSIONAL_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function testLoginFix() {
  console.log('🧪 Testando correção dos problemas de login...');
  console.log('============================================================');

  const tests = [
    {
      name: 'Services (professional_id)',
      table: 'services',
      filter: { professional_id: PROFESSIONAL_ID }
    },
    {
      name: 'Clients (user_id)',
      table: 'clients',
      filter: { user_id: USER_ID }
    },
    {
      name: 'Automation Logs (professional_id)',
      table: 'automation_logs',
      filter: { professional_id: PROFESSIONAL_ID }
    },
    {
      name: 'WhatsApp Configs (professional_id)',
      table: 'whatsapp_configs',
      filter: { professional_id: PROFESSIONAL_ID }
    },
    {
      name: 'WhatsApp Connection (professional_id)',
      table: 'whatsapp_connection',
      filter: { professional_id: PROFESSIONAL_ID }
    }
  ];

  let allPassed = true;

  for (const test of tests) {
    try {
      console.log(`\n🔍 Testando: ${test.name}`);
      
      const query = supabase
        .from(test.table)
        .select('*');
      
      // Aplicar filtros
      Object.entries(test.filter).forEach(([key, value]) => {
        query.eq(key, value);
      });
      
      const { data, error } = await query;
      
      if (error) {
        console.log(`❌ ERRO: ${error.message}`);
        console.log(`   Código: ${error.code}`);
        console.log(`   Detalhes: ${error.details}`);
        allPassed = false;
      } else {
        console.log(`✅ SUCESSO: ${data.length} registros encontrados`);
        if (data.length > 0) {
          console.log(`   Primeiro registro ID: ${data[0].id || 'N/A'}`);
        }
      }
    } catch (error) {
      console.log(`❌ EXCEÇÃO: ${error.message}`);
      allPassed = false;
    }
  }

  console.log('\n============================================================');
  if (allPassed) {
    console.log('🎉 TODOS OS TESTES PASSARAM! Os problemas de login foram resolvidos.');
  } else {
    console.log('⚠️ ALGUNS TESTES FALHARAM. Ainda há problemas de acesso.');
  }
  
  // Teste adicional: verificar se conseguimos fazer uma consulta simples
  console.log('\n🔍 Teste adicional: Consulta simples...');
  try {
    const { data, error } = await supabase
      .from('professionals')
      .select('id, name')
      .limit(1);
    
    if (error) {
      console.log(`❌ Erro na consulta simples: ${error.message}`);
    } else {
      console.log(`✅ Consulta simples funcionando: ${data.length} registros`);
    }
  } catch (error) {
    console.log(`❌ Exceção na consulta simples: ${error.message}`);
  }
  
  console.log('\n🏁 Teste finalizado!');
}

// Executar
testLoginFix().catch(console.error);