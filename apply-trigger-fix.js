import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function applyTriggerFix() {
  try {
    console.log('🔧 Aplicando correção nas triggers...\n');

    // Ler arquivo SQL
    const sql = readFileSync('fix-appointment-trigger.sql', 'utf8');

    // Executar SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      console.error('❌ Erro ao executar SQL:', error);
      
      // Tentar executar manualmente via query
      console.log('\n🔄 Tentando executar via query direta...');
      const { error: queryError } = await supabase.from('_sql').insert({ query: sql });
      
      if (queryError) {
        console.error('❌ Erro na query direta:', queryError);
        console.log('\n📝 Execute manualmente no Supabase SQL Editor:');
        console.log(sql);
      }
    } else {
      console.log('✅ Triggers corrigidas com sucesso!');
      console.log(data);
    }

  } catch (error) {
    console.error('❌ Erro:', error);
    console.log('\n📝 Execute o SQL manualmente no Supabase SQL Editor.');
  }
}

applyTriggerFix();
