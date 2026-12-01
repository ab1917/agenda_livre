// Script para verificar planos disponíveis

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function checkPlans() {
  console.log('🔍 VERIFICANDO PLANOS DISPONÍVEIS\n');
  
  try {
    const { data: plans, error } = await supabase
      .from('plans')
      .select('*')
      .order('name');
    
    if (error) {
      console.log('❌ Erro:', error.message);
      return;
    }
    
    if (!plans || plans.length === 0) {
      console.log('⚠️ Nenhum plano encontrado');
      return;
    }
    
    console.log(`✅ ${plans.length} plano(s) encontrado(s):\n`);
    
    for (const plan of plans) {
      console.log(`   • ${plan.name} (ID: ${plan.id})`);
      console.log(`     Descrição: ${plan.description || 'N/A'}`);
      console.log(`     Preço: R$ ${plan.price ? (plan.price / 100).toFixed(2) : 'N/A'}`);
      console.log('');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

checkPlans()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Erro:', error);
    process.exit(1);
  });
