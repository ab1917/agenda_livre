/**
 * Script para listar todos os profissionais e verificar se o ID existe
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

// ID procurado
const TARGET_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function listProfessionals() {
  console.log('🔍 Listando todos os profissionais...');
  console.log(`🎯 Procurando por ID: ${TARGET_ID}`);
  console.log('=' .repeat(80));

  try {
    const { data: professionals, error } = await supabase
      .from('professionals')
      .select('id, name, user_id, slug, plan, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Erro ao buscar profissionais:', error);
      return;
    }

    if (!professionals || professionals.length === 0) {
      console.log('⚠️ Nenhum profissional encontrado na base de dados');
      return;
    }

    console.log(`📊 Total de profissionais encontrados: ${professionals.length}`);
    console.log('');

    let targetFound = false;

    professionals.forEach((prof, index) => {
      const isTarget = prof.id === TARGET_ID;
      if (isTarget) {
        targetFound = true;
        console.log(`🎯 ENCONTRADO! Profissional ${index + 1}:`);
      } else {
        console.log(`${index + 1}. Profissional:`);
      }
      
      console.log(`   ID: ${prof.id}`);
      console.log(`   Nome: ${prof.name || 'Não informado'}`);
      console.log(`   User ID: ${prof.user_id || 'Não informado'}`);
      console.log(`   Slug: ${prof.slug || 'Não informado'}`);
      console.log(`   Plano: ${prof.plan || 'Não definido'}`);
      console.log(`   Criado em: ${prof.created_at}`);
      console.log(`   Atualizado em: ${prof.updated_at}`);
      console.log('');
    });

    if (!targetFound) {
      console.log('❌ O ID procurado não foi encontrado na lista de profissionais.');
      console.log('');
      console.log('🔍 Verificando se o ID pode estar em outra tabela...');
      
      // Verificar se o ID pode ser um user_id
      const matchByUserId = professionals.find(p => p.user_id === TARGET_ID);
      if (matchByUserId) {
        console.log('✅ ID encontrado como user_id:');
        console.log(`   Profissional: ${matchByUserId.name}`);
        console.log(`   ID do profissional: ${matchByUserId.id}`);
        console.log(`   User ID: ${matchByUserId.user_id}`);
      } else {
        console.log('❌ ID também não encontrado como user_id.');
      }
    } else {
      console.log('✅ ID encontrado com sucesso!');
    }

  } catch (error) {
    console.error('❌ Erro durante a busca:', error);
  }
}

// Executar listagem
listProfessionals().then(() => {
  console.log('🔚 Script finalizado.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});