import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function clearCache() {
  console.log('🗑️  Limpando cache do dashboard...\n');
  console.log('✅ Cache será limpo automaticamente no próximo refresh.');
  console.log('💡 O usuário pode forçar refresh clicando no botão "Atualizar estatísticas"');
}

clearCache();
