import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkPlanLimitsColumns() {
  const { data, error } = await supabase
    .from('plan_limits')
    .select('*')
    .limit(1)
    .single();

  if (error) {
    console.error('Erro:', error);
    return;
  }

  console.log('Colunas disponíveis em plan_limits:');
  console.log(Object.keys(data));
  console.log('\nDados de exemplo:');
  console.log(data);
}

checkPlanLimitsColumns();
