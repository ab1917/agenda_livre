#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAppointmentsStructure() {
  console.log('🔍 Verificando estrutura da tabela appointments...\n');

  try {
    // Obter uma amostra para ver as colunas
    const { data: sample, error } = await supabase
      .from('appointments')
      .select('*')
      .limit(1);

    if (error) {
      console.log('❌ Erro ao acessar appointments:', error.message);
      return;
    }

    if (sample && sample.length > 0) {
      console.log('✅ Colunas encontradas na tabela appointments:');
      const columns = Object.keys(sample[0]);
      columns.forEach(col => console.log(`   - ${col}`));
      
      console.log('\n📋 Dados de exemplo:');
      console.log(JSON.stringify(sample[0], null, 2));
    } else {
      console.log('⚠️  Tabela appointments está vazia');
      
      // Tentar obter estrutura de outra forma
      const { data: count } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true });
      
      console.log(`📊 Total de registros: ${count || 0}`);
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

if (require.main === module) {
  checkAppointmentsStructure().catch(console.error);
}

module.exports = { checkAppointmentsStructure };