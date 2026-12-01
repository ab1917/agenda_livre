// Script para verificar estrutura da tabela plan_limits

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function checkStructure() {
  console.log('🔍 VERIFICANDO ESTRUTURA DA TABELA plan_limits\n');
  
  try {
    // Buscar um registro qualquer para ver as colunas
    const { data, error } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(1)
      .single();
    
    if (error) {
      console.log('❌ Erro:', error.message);
      return;
    }
    
    if (!data) {
      console.log('⚠️ Nenhum registro encontrado');
      return;
    }
    
    console.log('✅ Colunas da tabela plan_limits:\n');
    Object.keys(data).forEach(key => {
      console.log(`   • ${key}: ${typeof data[key]} = ${data[key]}`);
    });
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

checkStructure()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Erro:', error);
    process.exit(1);
  });
