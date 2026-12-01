const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function debugCurrentUser() {
  try {
    console.log('🔍 Verificando usuários e seus profissionais...');
    
    // Buscar todos os usuários
    const { data: users, error: usersError } = await supabase.auth.admin.listUsers();
    
    if (usersError) {
      console.error('❌ Erro ao buscar usuários (tentando método alternativo):', usersError);
      
      // Método alternativo: buscar profissionais e seus user_ids
      const { data: professionals, error: profError } = await supabase
        .from('professionals')
        .select('id, name, user_id')
        .limit(10);
      
      if (profError) {
        console.error('❌ Erro ao buscar profissionais:', profError);
        return;
      }
      
      console.log(`👥 Profissionais encontrados: ${professionals?.length || 0}`);
      
      if (professionals && professionals.length > 0) {
        console.log('\n👤 Profissionais e seus user_ids:');
        
        for (const prof of professionals) {
          console.log(`\n📋 ${prof.name}`);
          console.log(`   Professional ID: ${prof.id}`);
          console.log(`   User ID: ${prof.user_id}`);
          
          // Verificar agendamentos para este profissional
          const { count } = await supabase
            .from('appointments')
            .select('*', { count: 'exact', head: true })
            .eq('professional_id', prof.id);
          
          console.log(`   📅 Agendamentos: ${count || 0}`);
          
          // Se este é o profissional com agendamentos, mostrar mais detalhes
          if (prof.id === '87aebc36-62b9-4481-bb3b-4b997b8149b2') {
            console.log('   🎯 ESTE É O PROFISSIONAL COM TODOS OS AGENDAMENTOS!');
            
            // Verificar se existe um usuário com este user_id
            console.log(`   🔍 Verificando se existe usuário com ID: ${prof.user_id}`);
          }
        }
      }
      
      return;
    }
    
    console.log(`👥 Total de usuários: ${users?.users?.length || 0}`);
    
    if (users?.users && users.users.length > 0) {
      console.log('\n👤 Usuários encontrados:');
      
      for (const user of users.users.slice(0, 10)) {
        console.log(`\n📧 ${user.email}`);
        console.log(`   User ID: ${user.id}`);
        console.log(`   Criado em: ${user.created_at}`);
        
        // Buscar profissional para este usuário
        const { data: professional, error: profError } = await supabase
          .from('professionals')
          .select('id, name')
          .eq('user_id', user.id)
          .single();
        
        if (professional) {
          console.log(`   👨‍💼 Profissional: ${professional.name} (ID: ${professional.id})`);
          
          // Verificar agendamentos
          const { count } = await supabase
            .from('appointments')
            .select('*', { count: 'exact', head: true })
            .eq('professional_id', professional.id);
          
          console.log(`   📅 Agendamentos: ${count || 0}`);
        } else {
          console.log(`   ❌ Sem perfil profissional`);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugCurrentUser();