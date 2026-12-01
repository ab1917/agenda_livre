import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const instances = [
  {
    instanceName: 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2',
    professionalId: '87aebc36-62b9-4481-bb3b-4b997b8149b2'
  },
  {
    instanceName: 'prof_cfa132bd_c693_44ab_9ea0_f9bcb715cdcd',
    professionalId: 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd'
  }
];

async function insertConnections() {
  console.log('🔄 Inserindo conexões WhatsApp...');
  
  for (const instance of instances) {
    console.log(`\n=== Processando ${instance.instanceName} ===`);
    
    try {
      // Verificar status na Evolution API
      const response = await fetch(`${process.env.EVOLUTION_API_URL}/instance/connectionState/${instance.instanceName}`, {
        headers: {
          'apikey': process.env.EVOLUTION_API_KEY
        }
      });
      
      if (!response.ok) {
        console.log(`❌ Erro ao consultar Evolution API: ${response.status}`);
        continue;
      }
      
      const apiData = await response.json();
      console.log('📡 Status na Evolution API:', apiData.state);
      
      let phoneNumber = null;
      let professionalName = null;
      
      if (apiData.state === 'open') {
        // Buscar detalhes da instância
        const detailsResponse = await fetch(`${process.env.EVOLUTION_API_URL}/instance/fetchInstances?instanceName=${instance.instanceName}`, {
          headers: {
            'apikey': process.env.EVOLUTION_API_KEY
          }
        });
        
        if (detailsResponse.ok) {
          const details = await detailsResponse.json();
          if (details && details.length > 0) {
            const instanceDetails = details[0];
            phoneNumber = instanceDetails.ownerJid?.replace('@s.whatsapp.net', '');
            professionalName = instanceDetails.profileName;
            console.log('📱 Detalhes:', { phoneNumber, professionalName });
          }
        }
      }
      
      // Inserir no banco
      const connectionData = {
        instance_name: instance.instanceName,
        professional_id: instance.professionalId,
        professional_name: professionalName || 'Nome não disponível',
        status: apiData.state === 'open' ? 'connected' : 'disconnected',
        phone_number: phoneNumber,
        phone_connected: apiData.state === 'open',
        last_connected_at: apiData.state === 'open' ? new Date().toISOString() : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      console.log('💾 Inserindo dados:', connectionData);
      
      const { data, error } = await supabase
        .from('whatsapp_connection')
        .insert(connectionData);
      
      if (error) {
        console.log('❌ Erro ao inserir:', error);
      } else {
        console.log('✅ Inserido com sucesso!');
      }
      
    } catch (error) {
      console.log('❌ Erro:', error.message);
    }
  }
  
  // Verificar resultado
  console.log('\n=== Verificando resultado ===');
  try {
    const { data: result, error: verifyError } = await supabase
      .from('whatsapp_connection')
      .select('*');
    
    if (verifyError) {
      console.log('Erro ao verificar resultado:', verifyError);
    } else {
      console.log('📊 Total de conexões no banco:', result?.length || 0);
      result?.forEach(conn => {
        console.log(`  - ${conn.instance_name}: ${conn.status} (${conn.phone_number || 'sem telefone'})`);
      });
    }
  } catch (error) {
    console.log('❌ Erro na verificação:', error.message);
  }
}

insertConnections().catch(console.error);