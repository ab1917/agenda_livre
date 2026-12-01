const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function searchProfessional() {
  const searchTerm = 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2';
  
  try {
    console.log(`🔍 Procurando profissional com termo: ${searchTerm}`);
    console.log('=' .repeat(60));
    
    // 1. Buscar por slug
    const { data: profBySlug, error: slugError } = await supabase
      .from('professionals')
      .select('*')
      .eq('slug', searchTerm);
    
    if (profBySlug && profBySlug.length > 0) {
      console.log('✅ Profissional encontrado por slug:');
      console.log(profBySlug[0]);
      return profBySlug[0];
    }
    
    // 2. Buscar por nome que contenha parte do termo
    const { data: profByName, error: nameError } = await supabase
      .from('professionals')
      .select('*')
      .ilike('name', '%87aebc36%');
    
    if (profByName && profByName.length > 0) {
      console.log('✅ Profissional encontrado por nome:');
      console.log(profByName[0]);
      return profByName[0];
    }
    
    // 3. Listar todos os profissionais para ver se há algum padrão
    const { data: allProfs, error: allError } = await supabase
      .from('professionals')
      .select('id, name, slug, user_id')
      .limit(10);
    
    console.log('📋 Primeiros 10 profissionais cadastrados:');
    if (allProfs) {
      allProfs.forEach((prof, index) => {
        console.log(`${index + 1}. ID: ${prof.id}`);
        console.log(`   Nome: ${prof.name}`);
        console.log(`   Slug: ${prof.slug}`);
        console.log(`   User ID: ${prof.user_id}`);
        console.log('');
      });
    }
    
    // 4. Verificar se existe algum profissional com dados de teste
    const { data: testProfs, error: testError } = await supabase
      .from('professionals')
      .select('*')
      .or('name.ilike.%test%,name.ilike.%prof%,slug.ilike.%prof%');
    
    if (testProfs && testProfs.length > 0) {
      console.log('🧪 Profissionais de teste encontrados:');
      testProfs.forEach(prof => {
        console.log(`- ${prof.name} (${prof.id})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

searchProfessional();