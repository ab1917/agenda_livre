import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY,
  {
    db: {
      schema: 'public'
    }
  }
);

async function clearTables() {
  try {
    // Tabelas prioritárias para limpar (serviços e agendamentos)
    const priorityTables = ['services', 'appointments', 'bookings'];
    
    // Limpeza das tabelas prioritárias
    for (const table of priorityTables) {
      console.log(`Limpando tabela ${table}...`);
      const { error } = await supabase
        .from(table)
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');
      
      if (error) {
        console.log(`ℹ️ Não foi possível limpar ${table}: ${error.message}`);
      } else {
        console.log(`✅ ${table} limpa com sucesso`);
      }
    }

    console.log('✅ Limpeza das tabelas principais concluída');
  } catch (error) {
    console.error('❌ Erro durante a limpeza:', error.message);
  }
}

clearTables();
