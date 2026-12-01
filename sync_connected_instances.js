import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const EVOLUTION_API_URL = process.env.VITE_EVOLUTION_API_URL;
const EVOLUTION_API_KEY = process.env.VITE_EVOLUTION_API_KEY;

async function checkEvolutionApiStatus(instanceName) {
  try {
    const response = await fetch(`${EVOLUTION_API_URL}/instance/connectionState/${instanceName}`, {
      headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY
      }
    });
    
    if (!response.ok) {
      console.error(`Erro ao verificar ${instanceName}: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Erro na requisição para ${instanceName}:`, error);
    return null;
  }
}

async function getInstanceDetails(instanceName) {
  try {
    const response = await fetch(`${EVOLUTION_API_URL}/instance/fetchInstances`, {
      headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY
      }
    });
    
    if (!response.ok) {
      console.error(`Erro ao buscar detalhes das instâncias: ${response.status}`);
      return null;
    }
    
    const instances = await response.json();
    return instances.find(inst => inst.name === instanceName);
  } catch (error) {
    console.error('Erro ao buscar detalhes das instâncias:', error);
    return null;
  }
}

async function syncInstance(instanceName, professionalId) {
  console.log(`\n=== Sincronizando ${instanceName} ===`);
  
  // Verificar status na Evolution API
  const connectionState = await checkEvolutionApiStatus(instanceName);
  if (!connectionState) {
    console.log(`❌ Não foi possível verificar o status de ${instanceName}`);
    return;
  }
  
  console.log(`📡 Status na Evolution API: ${connectionState.instance?.state}`);
  
  // Buscar detalhes da instância
  const instanceDetails = await getInstanceDetails(instanceName);
  if (!instanceDetails) {
    console.log(`❌ Não foi possível buscar detalhes de ${instanceName}`);
    return;
  }
  
  console.log(`📱 Detalhes:`, {
    connectionStatus: instanceDetails.connectionStatus,
    ownerJid: instanceDetails.ownerJid,
    profileName: instanceDetails.profileName
  });
  
  // Buscar dados do profissional
  const { data: professional, error: profError } = await supabase
    .from('professionals')
    .select('id, name')
    .eq('id', professionalId)
    .single();
  
  if (profError || !professional) {
    console.log(`❌ Profissional ${professionalId} não encontrado:`, profError);
    return;
  }
  
  // Determinar status
  const isConnected = connectionState.instance?.state === 'open' && instanceDetails.connectionStatus === 'open';
  const status = isConnected ? 'connected' : 'disconnected';
  const phoneNumber = instanceDetails.ownerJid ? instanceDetails.ownerJid.replace('@s.whatsapp.net', '') : null;
  
  console.log(`📊 Status calculado: ${status}`);
  console.log(`📞 Telefone: ${phoneNumber}`);
  
  // Sincronizar com o banco
  const { data, error } = await supabase
    .from('whatsapp_connection')
    .upsert({
      instance_name: instanceName,
      professional_id: professionalId,
      professional_name: professional.name,
      status: status,
      phone_number: phoneNumber,
      phone_connected: isConnected,
      last_connected_at: isConnected ? new Date().toISOString() : null,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'instance_name'
    });
  
  if (error) {
    console.error(`❌ Erro ao sincronizar ${instanceName}:`, error);
  } else {
    console.log(`✅ ${instanceName} sincronizado com sucesso!`);
  }
}

async function main() {
  console.log('🔄 Iniciando sincronização das instâncias conectadas...');
  
  // Instâncias conhecidas e seus profissionais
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
  
  for (const instance of instances) {
    await syncInstance(instance.instanceName, instance.professionalId);
  }
  
  console.log('\n✅ Sincronização concluída!');
  
  // Verificar resultado
  console.log('\n=== Verificando resultado ===');
  const { data: connections, error } = await supabase
    .from('whatsapp_connection')
    .select('instance_name, status, phone_number, professional_name')
    .in('instance_name', instances.map(i => i.instanceName));
  
  if (error) {
    console.error('Erro ao verificar resultado:', error);
  } else {
    connections.forEach(conn => {
      console.log(`📱 ${conn.instance_name}: ${conn.status} (${conn.phone_number || 'sem telefone'})`);
    });
  }
}

main().catch(console.error);