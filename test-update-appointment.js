import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testUpdate() {
  const appointmentId = 'e9584c77-db1d-44ce-9aa8-16af47906a86'; // último criado
  
  console.log('🔍 Tentando atualizar appointment:', appointmentId);
  
  const { data, error } = await supabase
    .from('appointments')
    .update({ 
      status: 'confirmed',
      payment_method: 'cash',
      payment_status: 'pending'
    })
    .eq('id', appointmentId)
    .select();

  if (error) {
    console.error('❌ Erro ao atualizar:', error);
  } else {
    console.log('✅ Atualizado com sucesso:', data);
  }
}

testUpdate();
