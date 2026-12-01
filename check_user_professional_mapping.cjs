#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkUserProfessionalMapping() {
  console.log('🔍 Verificando mapeamento entre user_id e professional_id...\n');

  try {
    // 1. Buscar IDs únicos do plan_limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('user_id')
      .order('created_at', { ascending: false });

    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }

    const uniqueUserIds = [...new Set(planLimits.map(p => p.user_id))];
    console.log(`📊 IDs únicos no plan_limits (${uniqueUserIds.length}):`);
    uniqueUserIds.forEach(id => console.log(`   - ${id}`));

    // 2. Buscar IDs únicos do automation_logs
    const { data: automationLogs, error: logError } = await supabase
      .from('automation_logs')
      .select('professional_id')
      .not('professional_id', 'is', null);

    if (logError) {
      console.error('❌ Erro ao buscar automation_logs:', logError);
      return;
    }

    const uniqueProfessionalIds = [...new Set(automationLogs.map(a => a.professional_id))];
    console.log(`\n📊 IDs únicos no automation_logs (${uniqueProfessionalIds.length}):`);
    uniqueProfessionalIds.forEach(id => console.log(`   - ${id}`));

    // 3. Verificar correspondências
    console.log('\n🔍 VERIFICANDO CORRESPONDÊNCIAS:');
    console.log('═'.repeat(60));

    const matches = uniqueUserIds.filter(userId => uniqueProfessionalIds.includes(userId));
    const noMatches = uniqueUserIds.filter(userId => !uniqueProfessionalIds.includes(userId));

    console.log(`✅ IDs que coincidem (${matches.length}):`);
    matches.forEach(id => console.log(`   - ${id}`));

    console.log(`\n❌ IDs sem correspondência (${noMatches.length}):`);
    noMatches.forEach(id => console.log(`   - ${id}`));

    // 4. Verificar se existe tabela de usuários/profissionais
    console.log('\n🔍 Verificando tabela de usuários...');
    const { data: users, error: userError } = await supabase
      .from('users')
      .select('id, email')
      .in('id', uniqueUserIds)
      .limit(5);

    if (userError) {
      console.log('❌ Erro ao acessar tabela users:', userError.message);
    } else {
      console.log('✅ Tabela users encontrada:');
      users.forEach(user => console.log(`   - ${user.id}: ${user.email}`));
    }

    // 5. Verificar se existe tabela de profissionais
    console.log('\n🔍 Verificando tabela de profissionais...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, user_id')
      .limit(5);

    if (profError) {
      console.log('❌ Erro ao acessar tabela professionals:', profError.message);
    } else {
      console.log('✅ Tabela professionals encontrada:');
      professionals.forEach(prof => console.log(`   - professional_id: ${prof.id}, user_id: ${prof.user_id}`));
      
      // Verificar se há mapeamento user_id -> professional_id
      console.log('\n🔍 Verificando mapeamento user_id -> professional_id...');
      for (const userId of uniqueUserIds.slice(0, 3)) {
        const { data: userProfs, error: mapError } = await supabase
          .from('professionals')
          .select('id')
          .eq('user_id', userId);

        if (!mapError && userProfs && userProfs.length > 0) {
          console.log(`   - user_id ${userId} -> professional_id ${userProfs[0].id}`);
        }
      }
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkUserProfessionalMapping();