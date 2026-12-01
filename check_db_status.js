import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkStatus() {
  try {
    // Verificar ambas as instâncias
    const instances = [
      'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2',
      'prof_cfa132bd_c693_44ab_9ea0_f9bcb715cdcd'
    ];
    
    for (const instanceName of instances) {
      console.log(`\n=== Verificando instância: ${instanceName} ===`);
      
      const { data, error } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('instance_name', instanceName);
      
      if (error) {
        console.error('Erro:', error);
      } else {
        console.log('Dados do banco:', JSON.stringify(data, null, 2));
      }
    }
    
    // Verificar todas as conexões
    console.log('\n=== Todas as conexões ===');
    const { data: allData, error: allError } = await supabase
      .from('whatsapp_connection')
      .select('instance_name, status, phone_number, last_connected_at, updated_at');
    
    if (allError) {
      console.error('Erro ao buscar todas:', allError);
    } else {
      console.log('Total de conexões:', allData.length);
      allData.forEach(conn => {
        console.log(`- ${conn.instance_name}: ${conn.status}`);
      });
    }
  } catch (err) {
    console.error('Erro na consulta:', err);
  }
}

checkStatus();